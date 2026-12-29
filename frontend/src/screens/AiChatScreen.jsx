import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { sendChatMessage } from '../services/aiService';
import { saveChatMessage, subscribeToChatMessages } from '../services/firestoreService';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

const QUICK_PROMPTS = [
  'Analyze today’s logged meals against my health goals',
  'Did I get enough protein and fiber from today’s meals?',
  'Suggest dinner based on my remaining calorie budget',
  'How do my logged meals impact my blood sugar & lab markers?',
];

export default function AiChatScreen({ currentUser = null, userProfile = null, meals = [], onBack }) {
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const scrollViewRef = useRef(null);
  const { keyboardHeight } = useKeyboardHeight();

  const goal = userProfile?.goalTitle || 'Clinical Nutrition & Metabolic Wellness';
  const diet = userProfile?.dietLabel || 'Indian Balanced Diet';
  const totalCaloriesLogged = meals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);

  const mealSummaryGreeting = meals.length > 0
    ? ` I see you have logged ${meals.length} meal${meals.length > 1 ? 's' : ''} today (${totalCaloriesLogged} kcal total). I have your exact meals in memory.`
    : ` You have not logged any meals yet today.`;

  const defaultGreeting = {
    id: 'welcome_greeting',
    sender: 'ai',
    text: `Namaste! I am Dr. Aisha, your clinical AI Nutritionist. I see your primary focus is "${goal}" following a ${diet} pattern.${mealSummaryGreeting} How can I optimize your meals, nutrition, or biomarkers today?`,
    time: 'Just now',
  };

  const [messages, setMessages] = useState([defaultGreeting]);

  // Load chat history from Firestore if logged in
  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsub = subscribeToChatMessages(currentUser.uid, (history) => {
      if (history && history.length > 0) {
        setMessages([defaultGreeting, ...history]);
      }
    });
    return () => unsub();
  }, [currentUser?.uid]);

  const handleSend = async (textToSend = null) => {
    const query = (textToSend || inputText).trim();
    if (!query || isTyping) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);
    setErrorMessage('');

    if (currentUser?.uid) {
      saveChatMessage(currentUser.uid, userMsg);
    }

    try {
      const result = await sendChatMessage(
        query,
        userProfile,
        [...messages, userMsg],
        meals
      );

      if (result.success) {
        const aiReply = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: result.text,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, aiReply]);
        if (currentUser?.uid) {
          saveChatMessage(currentUser.uid, aiReply);
        }
      } else {
        setErrorMessage(result.error || 'Failed to get response. Please try again.');
        // Add error message as AI response so user sees it in context
        const errorReply = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: `I apologize, but I encountered an issue processing your request. ${result.error || 'Please try again in a moment.'}`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
        };
        setMessages((prev) => [...prev, errorReply]);
      }
    } catch (err) {
      console.error('Chat send error:', err);
      const errorReply = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'I am unable to connect to the AI service right now. Please check your internet connection and try again.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
      };
      setMessages((prev) => [...prev, errorReply]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleRetry = () => {
    // Find last user message and retry
    const lastUserMsg = [...messages].reverse().find((m) => m.sender === 'user');
    if (lastUserMsg) {
      // Remove error message
      setMessages((prev) => {
        const lastMsg = prev[prev.length - 1];
        if (lastMsg?.isError) {
          return prev.slice(0, -1);
        }
        return prev;
      });
      handleSend(lastUserMsg.text);
    }
  };

  useEffect(() => {
    if (scrollViewRef.current) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, isTyping, keyboardHeight]);

  const dynamicPrompts = meals.length > 0
    ? [
        'What did I eat so far today?',
        'How is my protein intake today?',
        'What should I eat next based on my meals?',
        'Did I exceed my calorie target today?',
        'Healthy Indian snack under 150 kcal?',
      ]
    : QUICK_PROMPTS;

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        Platform.OS === 'android' && keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null,
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Top Clinical Header */}
      <View style={styles.chatHeader}>
        <View style={styles.headerAvatar}>
          <LinearGradient
            colors={[colors.aiGradientStart, colors.aiGradientEnd]}
            style={styles.headerAvatarGrad}
          >
            <MaterialIcons name="auto-awesome" size={20} color="#FFFFFF" />
          </LinearGradient>
          <View style={styles.onlineBadge} />
        </View>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>AI Clinical Dietitian</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            Powered by Gemini AI — Continuous Meal Memory Active
          </Text>
        </View>
      </View>

      {/* Chat Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.goalReminderCard}>
          <MaterialIcons name="shield" size={16} color={colors.primary} />
          <Text style={styles.goalReminderText}>
            Personalized for: <Text style={{ fontWeight: '700' }}>{goal}</Text> ({diet})
          </Text>
        </View>

        {meals.length > 0 && (
          <View style={styles.mealMemoryCard}>
            <MaterialIcons name="restaurant" size={15} color="#059669" />
            <Text style={styles.mealMemoryText}>
              Food Log Memory: <Text style={{ fontWeight: '700' }}>{meals.length} meal{meals.length > 1 ? 's' : ''} remembered</Text> ({totalCaloriesLogged} kcal eaten)
            </Text>
          </View>
        )}

        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          return (
            <View
              key={msg.id}
              style={[styles.messageRow, isAi ? styles.messageRowAi : styles.messageRowUser]}
            >
              {isAi && (
                <LinearGradient
                  colors={msg.isError ? ['#DC2626', '#EF4444'] : [colors.aiGradientStart, colors.aiGradientEnd]}
                  style={styles.aiAvatar}
                >
                  <MaterialIcons
                    name={msg.isError ? 'error-outline' : 'smart-toy'}
                    size={16}
                    color="#FFFFFF"
                  />
                </LinearGradient>
              )}

              <View style={[styles.bubble, isAi ? (msg.isError ? styles.bubbleError : styles.bubbleAi) : styles.bubbleUser]}>
                <Text style={[styles.messageText, isAi ? styles.messageTextAi : styles.messageTextUser]}>
                  {msg.text}
                </Text>
                {msg.isError && (
                  <TouchableOpacity style={styles.retryButton} onPress={handleRetry} activeOpacity={0.7}>
                    <MaterialIcons name="refresh" size={14} color={colors.primary} />
                    <Text style={styles.retryText}>Retry</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}

        {isTyping && (
          <View style={[styles.messageRow, styles.messageRowAi]}>
            <LinearGradient
              colors={[colors.aiGradientStart, colors.aiGradientEnd]}
              style={styles.aiAvatar}
            >
              <MaterialIcons name="smart-toy" size={16} color="#FFFFFF" />
            </LinearGradient>
            <View style={[styles.bubble, styles.bubbleAi, styles.typingBubble]}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.typingText}>Consulting meal diary & clinical nutrition knowledge...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Suggested Quick Prompts */}
      <View style={styles.promptsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promptsScroll}>
          {dynamicPrompts.map((prompt, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.promptChip}
              onPress={() => handleSend(prompt)}
              activeOpacity={0.7}
              disabled={isTyping}
            >
              <Text style={styles.promptChipText}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Bottom Input Box */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Ask about foods, calories, or blood sugar..."
          placeholderTextColor={colors.textMuted}
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={2000}
          editable={!isTyping}
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity
          style={[styles.sendButton, (!inputText.trim() || isTyping) && styles.sendButtonDisabled]}
          onPress={() => handleSend()}
          disabled={!inputText.trim() || isTyping}
          activeOpacity={0.85}
        >
          <MaterialIcons name="send" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingTop: 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    gap: 12,
  },
  headerAvatar: {
    position: 'relative',
  },
  headerAvatarGrad: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    fontWeight: '800',
    color: colors.textMain,
  },
  headerSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 20,
  },
  goalReminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E6F4EA',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    gap: 8,
  },
  goalReminderText: {
    fontSize: 11,
    color: colors.primary,
  },
  mealMemoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 16,
  },
  mealMemoryText: {
    fontSize: 11,
    color: '#065F46',
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 14,
    alignItems: 'flex-end',
  },
  messageRowAi: {
    justifyContent: 'flex-start',
  },
  messageRowUser: {
    justifyContent: 'flex-end',
  },
  aiAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '82%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 0,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  bubbleAi: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleError: {
    backgroundColor: '#FEF2F2',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  messageText: {
    ...typography.bodyMd,
    lineHeight: 21,
    fontSize: 14,
  },
  messageTextAi: {
    color: colors.textMain,
  },
  messageTextUser: {
    color: '#FFFFFF',
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  retryText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  typingText: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  promptsContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    borderTopWidth: 0,
  },
  promptsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  promptChip: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  promptChipText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    paddingBottom: Platform.OS === 'android' ? 24 : 14,
    gap: 10,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  input: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxHeight: 100,
    fontSize: 14,
    color: colors.textMain,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  sendButtonDisabled: {
    backgroundColor: '#CBD5E1',
  },
});
