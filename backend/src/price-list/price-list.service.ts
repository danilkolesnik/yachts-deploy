import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Pricelist } from './entities/pricelist.entity';
import { CatalogRevision } from './entities/catalog-revision.entity';
import { CreatePricelistDto } from './dto/pricelist.dto';
import { parseEuroNumber } from 'src/utils/pdfFormatters';
import { ASM_PRICELIST_2026, ASM_PRICELIST_REVISION } from './asm-pricelist-2026';

@Injectable()
export class PricelistService implements OnModuleInit {
  private readonly logger = new Logger(PricelistService.name);

  constructor(
    @InjectRepository(Pricelist)
    private readonly pricelistRepository: Repository<Pricelist>,
    @InjectRepository(CatalogRevision)
    private readonly catalogRevisionRepository: Repository<CatalogRevision>,
  ) {}

  async onModuleInit() {
    await this.pricelistRepository.manager.transaction(async (manager) => {
      const current = await manager.findOne(CatalogRevision, {
        where: { id: 'pricelist' },
      });
      if (current?.revision === ASM_PRICELIST_REVISION) return;

      await manager.clear(Pricelist);
      await manager.save(
        Pricelist,
        ASM_PRICELIST_2026.map((item) => manager.create(Pricelist, item)),
      );
      await manager.save(CatalogRevision, {
        id: 'pricelist',
        revision: ASM_PRICELIST_REVISION,
      });
      this.logger.log(
        `Replaced price list with ${ASM_PRICELIST_2026.length} services (${ASM_PRICELIST_REVISION})`,
      );
    });
  }

  async create(data: CreatePricelistDto) {
    if (!data.serviceName || data.priceInEuroWithoutVAT === undefined) {
      return {
        code: 400,
        message: 'Not all arguments',
      };
    }

    try {
      const result = await this.pricelistRepository.save(
        this.pricelistRepository.create({
          serviceName: data.serviceName,
          serviceNameHr: String(data.serviceNameHr ?? '').trim(),
          serviceCode: String(data.serviceCode ?? '').trim(),
          priceInEuroWithoutVAT: parseEuroNumber(data.priceInEuroWithoutVAT),
          unitsOfMeasurement: data.unitsOfMeasurement,
          description: data.description,
        })
      );

      return {
        code: 201,
        data: result,
      };
    } catch (err) {
      return {
        code: 500,
        message: err,
      };
    }
  }

  async deleteById(id: string) {
    if (!id) {
      return {
        code: 400,
        message: 'ID is required',
      };
    }

    try {
      const pricelist = await this.pricelistRepository.findOne({ where: { id } });

      if (!pricelist) {
        return {
          code: 404,
          message: 'Pricelist not found',
        };
      }

      await this.pricelistRepository.delete(id);

      return {
        code: 200,
        message: 'Pricelist deleted successfully',
      };
    } catch (err) {
      return {
        code: 500,
        message: err || 'Internal server error',
      };
    }
  }

  async update(id: string, data: Partial<CreatePricelistDto>) {
    if (!id || !Object.keys(data).length) {
      return {
        code: 400,
        message: 'ID and at least one field to update are required',
      };
    }

    try {
      const pricelist = await this.pricelistRepository.findOne({ where: { id } });

      if (!pricelist) {
        return {
          code: 404,
          message: 'Pricelist not found',
        };
      }

      Object.assign(pricelist, data);
      if (data.serviceNameHr !== undefined) {
        pricelist.serviceNameHr = String(data.serviceNameHr ?? '').trim();
      }
      if (data.serviceCode !== undefined) {
        pricelist.serviceCode = String(data.serviceCode ?? '').trim();
      }
      if (data.priceInEuroWithoutVAT !== undefined) {
        pricelist.priceInEuroWithoutVAT = parseEuroNumber(
          data.priceInEuroWithoutVAT,
        );
      }

      const updatedPricelist = await this.pricelistRepository.save(pricelist);

      return {
        code: 200,
        message: 'Pricelist updated successfully',
        data: updatedPricelist,
      };
    } catch (err) {
      return {
        code: 500,
        message: err instanceof Error ? err.message : 'Internal server error',
      };
    }
  }

  async findAll() {
    try {
      const pricelists = await this.pricelistRepository.find();
      return {
        code: 200,
        data: pricelists,
      };
    } catch (err) {
      return {
        code: 500,
        message: err instanceof Error ? err.message : 'Internal server error',
      };
    }
  }

  async findById(id: string) {
    const pricelist = await this.pricelistRepository.findOne({ where: { id } });
    return {
      code: 200,
      data: pricelist,
    };
  }
}