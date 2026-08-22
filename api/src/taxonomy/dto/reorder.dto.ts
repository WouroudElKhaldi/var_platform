import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsString } from 'class-validator';

/**
 * Payload for the drag-to-reorder endpoints.
 *
 * The whole ordered list is sent, not a single moved item: the dashboard's
 * sortable lists already know the final order after a drag, and sending it
 * wholesale means the server never has to reconstruct intent from a delta.
 * It also makes the write idempotent — replaying the same request is a no-op.
 */
export class ReorderDto {
  @ApiProperty({ type: [String], description: 'Every id in the collection, in the desired order' })
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  orderedIds!: string[];
}
