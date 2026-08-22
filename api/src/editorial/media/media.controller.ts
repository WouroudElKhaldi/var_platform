import {
  Controller, Delete, Get, HttpCode, Param, Post, Query, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { PaginationQueryDto } from '../../common/dto/pagination.dto';
import { MediaService } from './media.service';

@ApiTags('media')
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('upload')
  @RequireArea('media', 'edit')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload a file' })
  upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: RequestUser,
    @Query('submissionId') submissionId?: string,
    @Query('visibility') visibility?: 'public' | 'private',
  ) {
    return this.media.upload(file, { submissionId, visibility }, user);
  }

  @Get()
  @RequireArea('media', 'edit')
  @ApiOperation({ summary: 'Media library' })
  findAll(@Query() query: PaginationQueryDto) {
    return this.media.findAll(query);
  }

  @Get(':id/signed-url')
  @RequireArea('media')
  @ApiOperation({ summary: 'Short-lived URL for a private file' })
  signedUrl(@Param('id') id: string) {
    return this.media.signedUrlFor(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('media', 'edit')
  @ApiOperation({ summary: 'Delete an unattached file' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.media.remove(id, user);
  }
}
