import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity()
export class CatalogRevision {
  @PrimaryColumn()
  id: string;

  @Column({ default: '' })
  revision: string;
}
