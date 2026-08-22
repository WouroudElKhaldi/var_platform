import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous, CurrentUser, RequireArea } from '../common/decorators';
import type { RequestUser } from '../common/permissions';
import { EventsService } from './events.service';
import {
  CreateEventDto, EventQueryDto, RegisterDto, RegistrationQueryDto,
  SetFormFieldsDto, UpdateEventDto, UpdateRegistrationDto,
} from './dto/event.dto';

@ApiTags('workshops')
@Controller('workshops')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @AllowAnonymous()
  @ApiOperation({ summary: 'Public workshop listing' })
  findAll(@Query() query: EventQueryDto) {
    return this.events.findAllPublic(query);
  }

  @Get('slug/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'A workshop by slug, with its registration form' })
  findBySlug(@Param('slug') slug: string) {
    return this.events.findBySlugPublic(slug);
  }

  /**
   * Public registration. Guests may register without an account, so this is
   * anonymous — but rate-limited, since it writes and sends email.
   */
  @Post('slug/:slug/register')
  @AllowAnonymous()
  @Throttle({ default: { ttl: 3600_000, limit: 10 } })
  @ApiOperation({ summary: 'Register for a workshop' })
  register(@Param('slug') slug: string, @Body() dto: RegisterDto, @CurrentUser() user?: RequestUser) {
    return this.events.register(slug, dto, user);
  }

  @Get('manage/:id')
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Full workshop record, including the private join link' })
  findOne(@Param('id') id: string) {
    return this.events.findOne(id);
  }

  @Post()
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Create a workshop' })
  create(@Body() dto: CreateEventDto, @CurrentUser() user: RequestUser) {
    return this.events.create(dto, user);
  }

  @Patch(':id')
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Update a workshop' })
  update(@Param('id') id: string, @Body() dto: UpdateEventDto, @CurrentUser() user: RequestUser) {
    return this.events.update(id, dto, user);
  }

  @Put(':id/form-fields')
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Replace the registration form (only before anyone registers)' })
  setFormFields(
    @Param('id') id: string,
    @Body() dto: SetFormFieldsDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.events.setFormFields(id, dto, user);
  }

  @Get(':id/registrations')
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Registrants for a workshop' })
  findRegistrations(@Param('id') id: string, @Query() query: RegistrationQueryDto) {
    return this.events.findRegistrations(id, query);
  }

  @Patch('registrations/:registrationId')
  @RequireArea('workshops', 'edit')
  @ApiOperation({ summary: 'Update a registration (cancel, mark attended)' })
  updateRegistration(
    @Param('registrationId') registrationId: string,
    @Body() dto: UpdateRegistrationDto,
    @CurrentUser() user: RequestUser,
  ) {
    return this.events.updateRegistration(registrationId, dto, user);
  }
}
