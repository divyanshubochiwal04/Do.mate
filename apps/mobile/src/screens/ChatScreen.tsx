import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { chatStyles as styles } from '../components/chatStyles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, Bot, Sparkles, AlertCircle, LogOut } from 'lucide-react-native';
import { ActionCardRenderer } from '../components/ActionCardRenderer';
import { mobileApi } from '../services/api';
import { useAuthStore } from '../store/auth.store';
import { ChatMessage, MessageSender, TaskStatus } from '@domate/types';

export const ChatScreen: React.FC = () => {
  const [input, setInput] = useState('');
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const queryClient = useQueryClient();
  const { user, logout } = useAuthStore();

  // 1. Fetch conversations on mount to find or resume active thread
  const { data: conversations } = useQuery<any[]>({
    queryKey: ['mobile-conversations'],
    queryFn: () => mobileApi.get<any[]>('/chat/conversations'),
  });

  useEffect(() => {
    if (conversations && conversations.length > 0 && !activeConvId) {
      setActiveConvId(conversations[0].id);
    }
  }, [conversations, activeConvId]);

  // 2. Fetch messages for active conversation
  const { data: serverMessages, isLoading: isMessagesLoading } = useQuery<ChatMessage[]>({
    queryKey: ['mobile-messages', activeConvId],
    queryFn: () =>
      activeConvId
        ? mobileApi.get<ChatMessage[]>(`/chat/conversations/${activeConvId}/messages`)
        : Promise.resolve([]),
    enabled: !!activeConvId,
  });

  // Sync server messages to local messages
  useEffect(() => {
    if (serverMessages) {
      setLocalMessages(serverMessages);
    }
  }, [serverMessages]);

  // 3. Send Message Mutation with Instant Optimistic UI
  const sendMutation = useMutation({
    mutationFn: async (content: string) => {
      setErrorMessage(null);
      let convId = activeConvId;

      if (!convId) {
        const newConv = await mobileApi.post<any>('/chat/conversations', {
          title: content.slice(0, 30),
        });
        convId = newConv.id;
        setActiveConvId(newConv.id);
      }

      // Add user message optimistically
      const optimisticUserMsg: ChatMessage = {
        id: `temp-${Date.now()}`,
        conversationId: convId || 'default',
        sender: MessageSender.USER,
        content,
        createdAt: new Date().toISOString() as any,
      };

      setLocalMessages((prev) => [...prev, optimisticUserMsg]);

      // Call API
      const agentMsg = await mobileApi.post<ChatMessage>('/chat/messages', {
        conversationId: convId,
        content,
      });

      return { agentMsg, convId };
    },
    onSuccess: ({ agentMsg, convId }) => {
      setLocalMessages((prev) => [...prev, agentMsg]);
      queryClient.invalidateQueries({ queryKey: ['mobile-messages', convId] });
      queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
      queryClient.invalidateQueries({ queryKey: ['mobile-alarms'] });
    },
    onError: (err: any) => {
      setErrorMessage(err.message || 'Failed to send message.');
    },
  });

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || sendMutation.isPending) return;
    setInput('');
    sendMutation.mutate(text);
  };

  const [isExecutingAction, setIsExecutingAction] = useState(false);

  const handleStructuredAction = async (action: string, payload?: Record<string, unknown>) => {
    if (isExecutingAction) return;
    setIsExecutingAction(true);
    try {
      if (action === 'complete_task' && payload?.taskId) {
        await mobileApi.patch(`/tasks/${payload.taskId}`, { status: TaskStatus.COMPLETED });
        queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
        queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
        return;
      }
      if (action === 'start_task' && payload?.taskId) {
        await mobileApi.patch(`/tasks/${payload.taskId}`, { status: TaskStatus.IN_PROGRESS });
        queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
        queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
        return;
      }
      if (action === 'replan_day') {
        await mobileApi.post('/day-plans/replan', {
          date: new Date().toISOString().split('T')[0],
          reason: 'Replan requested from chat action',
        });
        queryClient.invalidateQueries({ queryKey: ['mobile-today'] });
        queryClient.invalidateQueries({ queryKey: ['mobile-tasks'] });
        return;
      }
      // Fallback: send text prompt
      handleSend(action.replace(/_/g, ' '));
    } catch (err: any) {
      setErrorMessage(err.message || 'Action execution failed.');
    } finally {
      setIsExecutingAction(false);
    }
  };

  const quickPrompts = [
    { label: '⚡ Plan my day today', text: 'Plan my day today' },
    { label: '🚀 Create high priority task', text: 'Create task Deploy frontend with high priority' },
    { label: '⏰ Set reminder at 5 PM', text: 'Set reminder for Team Sync at 5pm' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <View style={styles.aiAvatar}>
              <Sparkles size={16} color="#818cf8" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Do.mate Assistant</Text>
              <View style={styles.statusRow}>
                <View style={styles.onlineDot} />
                <Text style={styles.statusText}>
                  {user ? user.name : 'AI OS'} &bull; Active
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => {
                setActiveConvId(null);
                setLocalMessages([]);
              }}
              style={styles.newThreadBtn}
            >
              <Text style={styles.newThreadText}>+ New</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => logout()}
              style={styles.logoutBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <LogOut size={15} color="#94a3b8" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Error Banner */}
        {errorMessage && (
          <View style={styles.errorBanner}>
            <AlertCircle size={14} color="#f43f5e" />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        )}

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={localMessages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            isMessagesLoading ? (
              <View style={styles.emptyContainer}>
                <ActivityIndicator size="small" color="#818cf8" />
                <Text style={styles.emptySub}>Connecting to Do.mate Assistant...</Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                  <Bot size={44} color="#818cf8" />
                </View>
                <Text style={styles.emptyTitle}>What can I help you accomplish?</Text>
                <Text style={styles.emptySub}>
                  Talk to Do.mate in natural language to orchestrate your tasks, day schedules, and alarms.
                </Text>

                {/* Quick Prompts */}
                <View style={styles.quickPromptsContainer}>
                  <Text style={styles.quickPromptsHeading}>Quick Actions:</Text>
                  {quickPrompts.map((p, idx) => (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => handleSend(p.text)}
                      style={styles.quickPromptCard}
                    >
                      <Text style={styles.quickPromptText}>{p.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )
          }
          renderItem={({ item }) => {
            const isUser = item.sender === MessageSender.USER;
            return (
              <View
                style={[
                  styles.messageWrapper,
                  isUser ? styles.userMessageWrapper : styles.agentMessageWrapper,
                ]}
              >
                {!isUser && (
                  <View style={styles.botMessageAvatar}>
                    <Bot size={14} color="#818cf8" />
                  </View>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    isUser ? styles.userBubble : styles.agentBubble,
                  ]}
                >
                  <Text style={isUser ? styles.userText : styles.agentText}>{item.content}</Text>
                  {item.actionCard && (
                    <ActionCardRenderer
                      actionCard={item.actionCard as any}
                      onActionClick={(action, payload) => handleStructuredAction(action, payload)}
                    />
                  )}
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            sendMutation.isPending ? (
              <View style={styles.typingWrapper}>
                <View style={styles.botMessageAvatar}>
                  <Bot size={14} color="#818cf8" />
                </View>
                <View style={[styles.messageBubble, styles.agentBubble, styles.typingBubble]}>
                  <ActivityIndicator size="small" color="#818cf8" />
                  <Text style={styles.typingText}>Thinking...</Text>
                </View>
              </View>
            ) : null
          }
        />

        {/* Input Bar */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Type or dictate a command..."
            placeholderTextColor="#64748b"
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={!input.trim() || sendMutation.isPending}
            style={[
              styles.sendButton,
              (!input.trim() || sendMutation.isPending) && styles.sendButtonDisabled,
            ]}
          >
            <Send size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};


