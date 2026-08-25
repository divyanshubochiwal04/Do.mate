import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  createConversationSchema,
  sendChatMessageSchema,
  CreateConversationDto,
  SendChatMessageDto,
} from '@domate/contracts';

@ApiTags('Chat')
@Controller('chat')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('conversations')
  @ApiOperation({ summary: 'Create new conversation' })
  async createConversation(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(createConversationSchema)) dto: CreateConversationDto
  ) {
    return this.chatService.createConversation(userId, dto);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'Get all user conversations' })
  async getConversations(@CurrentUser('sub') userId: string) {
    return this.chatService.getConversations(userId);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Get message history of a conversation' })
  async getMessages(
    @CurrentUser('sub') userId: string,
    @Param('id') conversationId: string
  ) {
    return this.chatService.getMessages(userId, conversationId);
  }

  @Post('messages')
  @ApiOperation({ summary: 'Send message to chat and execute NLP action command' })
  async sendMessage(
    @CurrentUser('sub') userId: string,
    @Body(new ZodValidationPipe(sendChatMessageSchema)) dto: SendChatMessageDto
  ) {
    return this.chatService.processMessage(userId, dto);
  }
}
