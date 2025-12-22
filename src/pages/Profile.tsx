import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile, useUpdateAvatar, useUpdateProfile } from '@/hooks/useProfile';
import { useReadingList, useRemoveFromReadingList } from '@/hooks/useReadingList';
import { useUserPosts } from '@/hooks/useUserPosts';
import { useFollowCounts } from '@/hooks/useFollows';
import { useUnreadMessageCount } from '@/hooks/useMessages';
import { useCheckNameAvailable } from '@/hooks/useUniqueUsername';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { 
  ArrowLeft, 
  Camera, 
  User, 
  Mail, 
  Calendar, 
  BookOpen, 
  MessageSquare,
  Heart,
  Trash2,
  Loader2,
  Eye,
  BadgeCheck,
  MessageCircle,
  Pencil
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function Profile() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editNameOpen, setEditNameOpen] = useState(false);
  const [newName, setNewName] = useState('');
  
  const { data: profile, isLoading: profileLoading } = useUserProfile();
  const { data: readingList, isLoading: readingListLoading } = useReadingList();
  const { data: userPosts, isLoading: postsLoading } = useUserPosts();
  const { data: followCounts } = useFollowCounts(user?.id);
  const { data: unreadCount } = useUnreadMessageCount();
  const { mutate: updateAvatar, isPending: avatarUploading } = useUpdateAvatar();
  const { mutate: updateProfile, isPending: profileUpdating } = useUpdateProfile();
  const { mutate: removeFromReadingList } = useRemoveFromReadingList();
  const checkNameAvailable = useCheckNameAvailable();

  const handleEditNameOpen = () => {
    setNewName(profile?.full_name || '');
    setEditNameOpen(true);
  };

  const handleUpdateName = async () => {
    if (!newName.trim()) {
      toast({
        title: 'အမှား',
        description: 'အမည်ထည့်သွင်းပါ',
        variant: 'destructive',
      });
      return;
    }

    // Check if name is already taken
    try {
      const isAvailable = await checkNameAvailable.mutateAsync(newName.trim());
      if (!isAvailable) {
        toast({
          title: 'အမှား',
          description: 'ဤအမည်ကို အခြားသူတစ်ဦးက အသုံးပြုနေပြီးဖြစ်ပါသည်',
          variant: 'destructive',
        });
        return;
      }
    } catch {
      toast({
        title: 'အမှား',
        description: 'အမည်စစ်ဆေးရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
      return;
    }

    updateProfile(
      { full_name: newName.trim() },
      {
        onSuccess: () => {
          toast({
            title: 'အောင်မြင်ပါသည်',
            description: 'အမည်ပြောင်းပြီးပါပြီ',
          });
          setEditNameOpen(false);
        },
        onError: () => {
          toast({
            title: 'အမှား',
            description: 'အမည်ပြောင်းရန် မအောင်မြင်ပါ',
            variant: 'destructive',
          });
        },
      }
    );
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "အမှား",
        description: "ဓာတ်ပုံဖိုင်သာ ရွေးချယ်ပါ",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: "အမှား",
        description: "ဖိုင်အရွယ်အစား 2MB ထက် မကျော်ရပါ",
        variant: "destructive",
      });
      return;
    }

    updateAvatar(file, {
      onSuccess: () => {
        toast({
          title: "အောင်မြင်ပါသည်",
          description: "ပရိုဖိုင်ဓာတ်ပုံ ပြောင်းလဲပြီးပါပြီ",
        });
      },
      onError: () => {
        toast({
          title: "အမှား",
          description: "ဓာတ်ပုံတင်ရာတွင် အမှားရှိပါသည်",
          variant: "destructive",
        });
      },
    });
  };

  const handleRemoveBookmark = (bookId: string) => {
    removeFromReadingList(bookId, {
      onSuccess: () => {
        toast({
          title: "ဖယ်ရှားပြီးပါပြီ",
          description: "စာအုပ်ကို စာရင်းမှ ဖယ်ရှားပြီးပါပြီ",
        });
      },
    });
  };

  // No longer needed as status is removed from general posts

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="text-xl font-bold">ပရိုဖိုင်</h1>
            </div>
            <Button variant="ghost" size="icon" onClick={() => navigate('/messages')} className="relative">
              <MessageCircle className="h-5 w-5" />
              {unreadCount && unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-[10px] flex items-center justify-center text-primary-foreground font-medium">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-3xl">
        {/* Profile Card */}
        <Card className="glass mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Avatar */}
              <div className="relative group">
                <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-primary/20">
                  <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || 'User'} />
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                    {profile?.full_name?.charAt(0)?.toUpperCase() || <User className="h-10 w-10" />}
                  </AvatarFallback>
                </Avatar>
                <button
                  onClick={handleAvatarClick}
                  disabled={avatarUploading}
                  className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                >
                  {avatarUploading ? (
                    <Loader2 className="h-6 w-6 text-white animate-spin" />
                  ) : (
                    <Camera className="h-6 w-6 text-white" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>

              {/* User Info */}
              <div className="flex-1 text-center sm:text-left space-y-3">
                {profileLoading ? (
                  <>
                    <Skeleton className="h-8 w-48 mx-auto sm:mx-0" />
                    <Skeleton className="h-4 w-64 mx-auto sm:mx-0" />
                    <Skeleton className="h-4 w-40 mx-auto sm:mx-0" />
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <h2 className="text-2xl font-bold">{profile?.full_name || 'အမည်မသိ'}</h2>
                      {isAdmin && (
                        <BadgeCheck className="h-6 w-6 text-blue-500 fill-blue-500/20" />
                      )}
                      <Dialog open={editNameOpen} onOpenChange={setEditNameOpen}>
                        <DialogTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleEditNameOpen}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>အမည်ပြင်ဆင်ရန်</DialogTitle>
                            <DialogDescription>
                              သင့်အမည်အသစ်ထည့်သွင်းပါ
                            </DialogDescription>
                          </DialogHeader>
                          <Input
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="အမည်ထည့်ပါ"
                          />
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setEditNameOpen(false)}>
                              ပယ်ဖျက်ရန်
                            </Button>
                            <Button onClick={handleUpdateName} disabled={profileUpdating}>
                              {profileUpdating ? 'သိမ်းနေသည်...' : 'သိမ်းရန်'}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                    {/* Follower counts */}
                    <div className="flex items-center justify-center sm:justify-start gap-4 text-sm text-muted-foreground">
                      <span><strong className="text-foreground">{followCounts?.followers || 0}</strong> followers</span>
                      <span><strong className="text-foreground">{followCounts?.following || 0}</strong> following</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-muted-foreground">
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <Mail className="h-4 w-4" />
                        <span className="text-sm">{user.email}</span>
                      </div>
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <Calendar className="h-4 w-4" />
                        <span className="text-sm">
                          {profile?.created_at 
                            ? format(new Date(profile.created_at), 'yyyy MMM dd')
                            : 'N/A'
                          } မှ စတင်
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Activity Tabs */}
        <Tabs defaultValue="reading-list" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="reading-list" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">နောက်မှဖတ်ရန်</span>
              <span className="sm:hidden">ဖတ်ရန်</span>
            </TabsTrigger>
            <TabsTrigger value="my-posts" className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">ကျွန်ုပ်၏ ပို့စ်များ</span>
              <span className="sm:hidden">ပို့စ်များ</span>
            </TabsTrigger>
          </TabsList>

          {/* Reading List Tab */}
          <TabsContent value="reading-list" className="animate-fade-in">
            {readingListLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-[3/4] w-full" />
                    <Skeleton className="h-4 w-3/4" />
                  </div>
                ))}
              </div>
            ) : readingList?.length ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {readingList.map((item) => (
                  <Card key={item.id} className="glass overflow-hidden group">
                    <div className="aspect-[3/4] relative overflow-hidden">
                      {item.book.cover_url ? (
                        <img
                          src={item.book.cover_url}
                          alt={item.book.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-secondary flex items-center justify-center">
                          <BookOpen className="h-10 w-10 text-muted-foreground" />
                        </div>
                      )}
                      {item.book.category && (
                        <Badge className="absolute top-2 right-2 bg-primary/90 text-xs">
                          {item.book.category}
                        </Badge>
                      )}
                    </div>
                    <CardHeader className="pb-2 px-3">
                      <CardTitle className="text-sm line-clamp-2">{item.book.title}</CardTitle>
                      {item.book.author && (
                        <CardDescription className="text-xs text-primary">{item.book.author}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="px-3 pb-3 flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => navigate(`/read/${item.book.id}`)}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        ဖတ်ရန်
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveBookmark(item.book.id)}
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <BookOpen className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">သိမ်းဆည်းထားသော စာအုပ်မရှိသေးပါ</p>
                <Button variant="outline" className="mt-4" onClick={() => navigate('/')}>
                  စာအုပ်များ ရှာဖွေရန်
                </Button>
              </div>
            )}
          </TabsContent>

          {/* My Posts Tab */}
          <TabsContent value="my-posts" className="animate-fade-in">
            {postsLoading ? (
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            ) : userPosts?.length ? (
              <div className="space-y-4">
                {userPosts.map((post) => (
                  <Card key={post.id} className="glass">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <CardTitle className="text-base line-clamp-2">{post.content}</CardTitle>
                          {post.description && (
                            <CardDescription className="text-sm mt-1 line-clamp-2">
                              {post.description}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                      {post.image_url && (
                        <img
                          src={post.image_url}
                          alt="Post"
                          className="mt-3 rounded-lg max-h-48 object-cover w-full"
                        />
                      )}
                    </CardHeader>
                    <CardContent className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1">
                          <Heart className="h-4 w-4" />
                          {post.likes_count}
                        </span>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="h-4 w-4" />
                          {post.comments_count}
                        </span>
                        <span>
                          {format(new Date(post.created_at), 'yyyy MMM dd')}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate('/forum')}
                      >
                        ကြည့်ရှုရန်
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">ပို့စ်များ မရှိသေးပါ</p>
                <Button variant="outline" className="mt-4" onClick={() => navigate('/forum')}>
                  ဖိုရမ်သို့ သွားရန်
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
