import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAppStore } from '@/store/AppStoreContext';
import { COLORS, RADIUS } from '@/theme/tokens';

const QUICK_REPLIES = [
  'Je suis devant l’entrée principale.',
  'Pouvez-vous confirmer votre heure d’arrivée ?',
  'Merci, bien reçu !',
];

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bookings, messages, currentUser, sendChatMessage } = useAppStore();
  const [text, setText] = useState('');

  const booking = bookings.find((b) => b.id === id);
  const chatMessages = messages.filter((m) => m.bookingId === id);

  const handleSend = (msgText?: string) => {
    const content = (msgText ?? text).trim();
    if (!content || !id) return;
    sendChatMessage(id, content);
    if (!msgText) setText('');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      {booking && (
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>
            {booking.reference} • {booking.driverName ?? 'Chauffeur'}
          </Text>
          <Text style={styles.bannerSub} numberOfLines={1}>
            {booking.originAddress} → {booking.destinationAddress}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.messagesList}>
        {chatMessages.map((m) => {
          const isMe = m.senderId === currentUser?.id;
          return (
            <View
              key={m.id}
              style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleOther]}
            >
              <Text style={[styles.sender, isMe && { color: '#DBEAFE' }]}>{m.senderName}</Text>
              <Text style={[styles.msgText, isMe && { color: '#FFFFFF' }]}>{m.text}</Text>
            </View>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickBar}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 12 }}
      >
        {QUICK_REPLIES.map((qr) => (
          <Pressable key={qr} style={styles.quickChip} onPress={() => handleSend(qr)}>
            <Text style={styles.quickText}>{qr}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Écrire un message..."
        />
        <Pressable style={styles.sendBtn} onPress={() => handleSend()}>
          <Ionicons name="send" size={18} color="#FFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  banner: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  bannerTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy },
  bannerSub: { fontSize: 12, color: COLORS.muted },
  messagesList: { padding: 16, gap: 10 },
  bubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: RADIUS.lg,
    gap: 3,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primaryLight,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderBottomLeftRadius: 4,
  },
  sender: { fontSize: 10, fontWeight: '700', color: COLORS.muted },
  msgText: { fontSize: 14, color: COLORS.navy, lineHeight: 19 },
  quickBar: { maxHeight: 42, marginBottom: 6 },
  quickChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  quickText: { fontSize: 12, color: COLORS.slate, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
