import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { z } from 'zod';

import {
  MAX_RANDOM_SORT_SEED,
  isSortField,
  type BookQuery,
  type LibraryFolderQuery,
  type LibraryFolderItemsQuery,
  type JumpBucketsQuery,
  type SortField,
} from '@bookorbit/types';

import { MAX_BOOK_QUERY_OFFSET_ROWS, isBookQueryOffsetWithinLimit } from '../../../common/constants/pagination.constants';
import { groupRuleSchema } from '../utils/group-rule.validator';

const sortFieldSchema = z.custom<SortField>((value) => typeof value === 'string' && isSortField(value), { message: 'Unsupported sort field' });

const bookQuerySchema = z.object({
  collapseSeries: z.boolean().optional(),
  collapseLinked: z.boolean().optional(),
  filter: groupRuleSchema(5).optional(),
  q: z.string().max(200).optional(),
  randomSeed: z.number().int().min(0).max(MAX_RANDOM_SORT_SEED).optional(),
  sort: z
    .array(
      z.object({
        field: sortFieldSchema,
        dir: z.enum(['asc', 'desc']),
      }),
    )
    .max(5)
    .default([]),
  pagination: z
    .object({
      page: z.number().int().min(0).default(0),
      size: z.number().int().min(1).max(200).default(50),
    })
    .superRefine((pagination, ctx) => {
      if (!isBookQueryOffsetWithinLimit(pagination.page * pagination.size)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `pagination window is too deep; page * size must be <= ${MAX_BOOK_QUERY_OFFSET_ROWS}`,
          path: ['page'],
        });
      }
    })
    .default({ page: 0, size: 50 }),
});

const segment = z
  .string()
  .min(1)
  .max(255)
  .refine((value) => value !== '.' && value !== '..' && !/[/\\\p{Cc}]/u.test(value) && Buffer.byteLength(value) <= 255);

const folderQuerySchema = bookQuerySchema
  .pick({ pagination: true })
  .extend({
    rootId: z.number().int().positive().max(2147483647),
    segments: z
      .array(segment)
      .max(256)
      .refine((parts) => Buffer.byteLength(parts.join('/')) <= 4096),
  })
  .strict();

const folderItemsSchema = folderQuerySchema.extend({
  sort: z
    .array(z.object({ field: z.enum(['title', 'addedAt']), dir: z.enum(['asc', 'desc']) }).strict())
    .max(1)
    .default([{ field: 'title', dir: 'asc' }]),
});

@Injectable()
export class LibraryFolderQueryPipe implements PipeTransform {
  transform(value: unknown): LibraryFolderQuery {
    const result = folderQuerySchema.safeParse(value);
    if (!result.success) throw new BadRequestException('Invalid folder query');
    return result.data;
  }
}

@Injectable()
export class LibraryFolderItemsPipe implements PipeTransform {
  transform(value: unknown): LibraryFolderItemsQuery {
    const result = folderItemsSchema.safeParse(value);
    if (!result.success) throw new BadRequestException('Invalid folder items query');
    return result.data;
  }
}

const jumpBucketsQuerySchema = bookQuerySchema.extend({
  maxBuckets: z.number().int().min(8).max(64).default(32),
});

@Injectable()
export class BookQueryPipe implements PipeTransform {
  transform(value: unknown): BookQuery {
    const result = bookQuerySchema.safeParse(value ?? {});
    if (!result.success) throw new BadRequestException(result.error.flatten());
    return result.data as BookQuery;
  }
}

@Injectable()
export class JumpBucketsQueryPipe implements PipeTransform {
  transform(value: unknown): JumpBucketsQuery {
    const result = jumpBucketsQuerySchema.safeParse(value ?? {});
    if (!result.success) throw new BadRequestException(result.error.flatten());
    return result.data as JumpBucketsQuery;
  }
}
