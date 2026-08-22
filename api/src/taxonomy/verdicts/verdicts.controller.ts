import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../../common/decorators';
import type { RequestUser } from '../../common/permissions';
import { ReorderDto } from '../dto/reorder.dto';
import { VerdictsService } from './verdicts.service';
import { CreateVerdictDto, UpdateVerdictDto } from './dto/verdict.dto';

@ApiTags('taxonomy')
@Controller('verdicts')
export class VerdictsController {
  constructor(private readonly verdicts: VerdictsService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'List all verdict labels, in display order' })
  findAll() {
    return this.verdicts.findAll();
  }

  // Declared before ':id' so it isn't swallowed by the param route.
  @Get('counts')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Published fact-check count per verdict, for the public widget' })
  counts() {
    return this.verdicts.counts();
  }

  @Get(':id')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A single verdict by id' })
  findOne(@Param('id') id: string) {
    return this.verdicts.findOne(id);
  }

  @Post()
  @RequireArea('verdicts', 'edit')
  @ApiOperation({ summary: 'Create a verdict label' })
  create(@Body() dto: CreateVerdictDto, @CurrentUser() user: RequestUser) {
    return this.verdicts.create(dto, user);
  }

  @Put('reorder')
  @RequireArea('verdicts', 'edit')
  @ApiOperation({ summary: 'Persist a new display order for every verdict' })
  reorder(@Body() dto: ReorderDto, @CurrentUser() user: RequestUser) {
    return this.verdicts.reorder(dto.orderedIds, user);
  }

  @Patch(':id')
  @RequireArea('verdicts', 'edit')
  @ApiOperation({ summary: 'Update a verdict label' })
  update(@Param('id') id: string, @Body() dto: UpdateVerdictDto, @CurrentUser() user: RequestUser) {
    return this.verdicts.update(id, dto, user);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequireArea('verdicts', 'edit')
  @ApiOperation({ summary: 'Delete a verdict, if no fact-check carries it' })
  async remove(@Param('id') id: string, @CurrentUser() user: RequestUser) {
    await this.verdicts.remove(id, user);
  }
}
