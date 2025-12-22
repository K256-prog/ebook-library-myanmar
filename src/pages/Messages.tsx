import { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useConversations, useMessagesWithUser, useSendMessage, useMarkMessagesAsRead } from '@/hooks/useMessages';
import { usePublicProfile } from '@/hooks/usePublicProfile';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, Send, Image, X, MessageCircle, Check, CheckCheck } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

interface PendingMessage {
  id: string;
  content: string | null;
  image_url: string | null;
  status: 'sending' | 'sent' | 'error';
  created_at: string;
}

export default function Messages() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const selectedUserId = searchParams.get('user');
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pendingMessages, setPendingMessages] = useState<PendingMessage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations, isLoading: conversationsLoading } = useConversations();
  const { data: messages, isLoading: messagesLoading } = useMessagesWithUser(selectedUserId || undefined);
  const { data: selectedProfile } = usePublicProfile(selectedUserId || undefined);
  const sendMessage = useSendMessage();
  const markAsRead = useMarkMessagesAsRead();

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingMessages]);

  // Mark messages as read when viewing conversation
  useEffect(() => {
    if (selectedUserId && messages?.some((m) => !m.is_read && m.sender_id === selectedUserId)) {
      markAsRead.mutate(selectedUserId);
    }
  }, [selectedUserId, messages]);

  // Clear pending messages that now exist in the real messages
  useEffect(() => {
    if (messages) {
      setPendingMessages((prev) => 
        prev.filter((pm) => !messages.some((m) => 
          m.content === pm.content && Math.abs(new Date(m.created_at).getTime() - new Date(pm.created_at).getTime()) < 10000
        ))
      );
    }
  }, [messages]);

  if (!user) {
    navigate('/auth');
    return null;
  }

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async () => {
    if (!selectedUserId || (!message.trim() && !selectedImage)) return;

    const tempId = `pending-${Date.now()}`;
    const pendingMsg: PendingMessage = {
      id: tempId,
      content: message.trim() || null,
      image_url: imagePreview,
      status: 'sending',
      created_at: new Date().toISOString(),
    };

    // Add to pending messages
    setPendingMessages((prev) => [...prev, pendingMsg]);
    
    const msgContent = message.trim();
    const imgFile = selectedImage;
    setMessage('');
    setSelectedImage(null);
    setImagePreview(null);

    try {
      await sendMessage.mutateAsync({
        receiverId: selectedUserId,
        content: msgContent || undefined,
        imageFile: imgFile || undefined,
      });
      // Mark as sent
      setPendingMessages((prev) => 
        prev.map((pm) => pm.id === tempId ? { ...pm, status: 'sent' } : pm)
      );
    } catch (error) {
      // Mark as error
      setPendingMessages((prev) => 
        prev.map((pm) => pm.id === tempId ? { ...pm, status: 'error' } : pm)
      );
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border p-4 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        {selectedUserId && selectedProfile ? (
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarImage src={selectedProfile.avatar_url || undefined} />
              <AvatarFallback>{selectedProfile.full_name?.[0] || 'U'}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{selectedProfile.full_name || 'Unknown User'}</span>
          </div>
        ) : (
          <h1 className="text-lg font-semibold">Messages</h1>
        )}
      </div>

      <div className="flex-1 flex">
        {/* Conversations List */}
        <div className={`${selectedUserId ? 'hidden md:block' : ''} w-full md:w-80 border-r border-border bg-card`}>
          <ScrollArea className="h-[calc(100vh-73px)]">
            {conversationsLoading ? (
              <div className="p-4 text-center text-muted-foreground">Loading...</div>
            ) : conversations?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No messages yet</p>
              </div>
            ) : (
              conversations?.map((conv) => (
                <button
                  key={conv.user_id}
                  onClick={() => navigate(`/messages?user=${conv.user_id}`)}
                  className={`w-full p-4 flex items-center gap-3 hover:bg-accent/50 transition-colors border-b border-border ${
                    selectedUserId === conv.user_id ? 'bg-accent' : ''
                  }`}
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={conv.avatar_url || undefined} />
                    <AvatarFallback>{conv.full_name?.[0] || 'U'}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-medium truncate">{conv.full_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(conv.last_message_time), 'MMM d')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground truncate">{conv.last_message}</p>
                      {conv.unread_count > 0 && (
                        <span className="bg-primary text-primary-foreground text-xs rounded-full px-2 py-0.5 ml-2">
                          {conv.unread_count}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </ScrollArea>
        </div>

        {/* Chat Area */}
        {selectedUserId ? (
          <div className="flex-1 flex flex-col">
            <ScrollArea className="flex-1 p-4">
              {messagesLoading ? (
                <div className="text-center text-muted-foreground">Loading messages...</div>
              ) : messages?.length === 0 && pendingMessages.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">
                  <p>No messages yet. Say hello! 👋</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Actual messages */}
                  {messages?.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.sender_id === user.id ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl p-3 ${
                          msg.sender_id === user.id
                            ? 'bg-primary text-primary-foreground rounded-br-sm'
                            : 'bg-accent rounded-bl-sm'
                        }`}
                      >
                        {msg.image_url && (
                          <img
                            src={msg.image_url}
                            alt="Shared image"
                            className="rounded-lg max-w-full mb-2 cursor-pointer"
                            onClick={() => window.open(msg.image_url!, '_blank')}
                          />
                        )}
                        {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                        <div className={`flex items-center justify-end gap-1 mt-1 ${msg.sender_id === user.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          <span className="text-xs">{format(new Date(msg.created_at), 'HH:mm')}</span>
                          {msg.sender_id === user.id && (
                            <CheckCheck className="h-4 w-4" />
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {/* Pending messages */}
                  {pendingMessages.map((msg) => (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[70%] rounded-2xl p-3 bg-primary text-primary-foreground rounded-br-sm">
                        {msg.image_url && (
                          <img
                            src={msg.image_url}
                            alt="Sending image"
                            className="rounded-lg max-w-full mb-2 opacity-70"
                          />
                        )}
                        {msg.content && <p className="whitespace-pre-wrap">{msg.content}</p>}
                        <div className="flex items-center justify-end gap-1 mt-1">
                          <span className="text-xs text-primary-foreground/70">
                            {format(new Date(msg.created_at), 'HH:mm')}
                          </span>
                          {msg.status === 'sending' && (
                            <Check className="h-4 w-4 text-primary-foreground/50 animate-pulse" />
                          )}
                          {msg.status === 'sent' && (
                            <CheckCheck className="h-4 w-4 text-primary-foreground/70" />
                          )}
                          {msg.status === 'error' && (
                            <span className="text-xs text-red-300 ml-1">ပို့ရန်မအောင်မြင်ပါ</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  <div ref={messagesEndRef} />
                </div>
              )}
            </ScrollArea>

            {/* Image Preview */}
            {imagePreview && (
              <div className="p-2 border-t border-border bg-card">
                <div className="relative inline-block">
                  <img src={imagePreview} alt="Preview" className="h-20 rounded-lg" />
                  <button
                    onClick={() => {
                      setSelectedImage(null);
                      setImagePreview(null);
                    }}
                    className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full p-1"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Message Input */}
            <div className="p-4 border-t border-border bg-card flex items-center gap-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImageSelect}
                accept="image/*"
                className="hidden"
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => fileInputRef.current?.click()}
                className="shrink-0"
              >
                <Image className="h-5 w-5" />
              </Button>
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type a message..."
                className="flex-1"
              />
              <Button
                onClick={handleSend}
                disabled={!message.trim() && !selectedImage}
                size="icon"
                className="shrink-0"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="hidden md:flex flex-1 items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageCircle className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p>Select a conversation to start messaging</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
