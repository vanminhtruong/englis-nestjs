import { Entity, Index, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('backgrounds')
@Index('IDX_background_active_order', ['isActive', 'sortOrder', 'createdAt', 'id'])
@Index('IDX_background_active_category_order', ['isActive', 'category', 'sortOrder', 'createdAt', 'id'])
export class Background {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 100 })
    name: string;

    @Column({ type: 'text' })
    url: string;

    @Column({ type: 'varchar', length: 100, nullable: true })
    category: string;

    @Column({ type: 'varchar', length: 50, nullable: true })
    icon: string;

    @Column({ type: 'varchar', length: 20, nullable: true })
    color: string;

    @Column({ type: 'boolean', default: true })
    isActive: boolean;

    @Column({ type: 'int', default: 0 })
    sortOrder: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
