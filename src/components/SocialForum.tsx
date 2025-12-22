import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  useForumPosts,
  useCreateForumPost,
  useTogglePostLike,
  useDeleteForumPost,
  usePostComments,
  useCreateComment,
  useDeleteComment,
  useReportPost,
  ForumPost,
  PostComment,
} from '@/hooks/useForumPosts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Heart,
  MessageSquarePlus,
  User,
  Calendar,
  Trash2,
  BadgeCheck,
  MessageCircle,
  Flag,
  Image,
  Send,
  ChevronDown,
  ChevronUp,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';

function convertToMyanmarNumber(num: number): string {
  const myanmarDigits = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];
  return num.toString().split('').map(d => myanmarDigits[parseInt(d)] || d).join('');
}

function CommentsSection({ post }: { post: ForumPost }) {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const { data: comments, isLoading } = usePostComments(post.id);
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();
  const [newComment, setNewComment] = useState('');

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;
    
    try {
      await createComment.mutateAsync({
        postId: post.id,
        content: newComment.trim(),
      });
      setNewComment('');
    } catch {
      toast({
        title: 'အမှား',
        description: 'မှတ်ချက် ပေးရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteComment.mutateAsync({ commentId, postId: post.id });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'မှတ်ချက် ဖျက်ပြီးပါပြီ',
      });
    } catch {
      toast({
        title: 'အမှား',
        description: 'ဖျက်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="border-t border-border pt-4 mt-4 space-y-4">
      {/* Comment Input */}
      <div className="flex gap-2">
        <Input
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="မှတ်ချက်ရေးပါ..."
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmitComment();
            }
          }}
        />
        <Button
          size="icon"
          onClick={handleSubmitComment}
          disabled={createComment.isPending || !newComment.trim()}
        >
          {createComment.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : comments?.length ? (
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={post.id}
              canDelete={user?.id === comment.user_id || isAdmin}
              onDelete={handleDeleteComment}
            />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-2">
          မှတ်ချက် မရှိသေးပါ
        </p>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  postId,
  canDelete,
  onDelete,
}: {
  comment: PostComment;
  postId: string;
  canDelete: boolean;
  onDelete: (commentId: string) => void;
}) {
  const navigate = useNavigate();

  return (
    <div className="flex gap-2 items-start">
      <Avatar
        className="h-8 w-8 cursor-pointer"
        onClick={() => navigate(`/user/${comment.user_id}`)}
      >
        <AvatarImage src={comment.user_avatar_url || undefined} />
        <AvatarFallback className="bg-primary/10 text-primary text-xs">
          {comment.user_name?.charAt(0)?.toUpperCase() || <User className="h-3 w-3" />}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 bg-secondary/50 rounded-lg px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(`/user/${comment.user_id}`)}
            className="text-sm font-medium hover:underline"
          >
            {comment.user_name}
          </button>
          {comment.user_is_admin && (
            <BadgeCheck className="h-3 w-3 text-blue-500 fill-blue-500/20" />
          )}
        </div>
        <p className="text-sm text-foreground mt-1">{comment.content}</p>
        <span className="text-xs text-muted-foreground">
          {format(new Date(comment.created_at), 'MMM dd, HH:mm')}
        </span>
      </div>
      {canDelete && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive"
          onClick={() => onDelete(comment.id)}
        >
          <Trash2 className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}

function PostCard({ post }: { post: ForumPost }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const toggleLike = useTogglePostLike();
  const deletePost = useDeleteForumPost();
  const reportPost = useReportPost();
  const [isExpanded, setIsExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const handleUserClick = () => {
    navigate(`/user/${post.user_id}`);
  };

  const handleLike = async () => {
    try {
      await toggleLike.mutateAsync({
        postId: post.id,
        hasLiked: post.user_has_liked,
      });
    } catch {
      toast({
        title: 'အမှား',
        description: 'လုပ်ဆောင်မှု မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deletePost.mutateAsync(post.id);
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'ပို့စ့် ဖျက်ပြီးပါပြီ',
      });
    } catch {
      toast({
        title: 'အမှား',
        description: 'ဖျက်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleReport = async () => {
    if (!reportReason.trim()) {
      toast({
        title: 'အမှား',
        description: 'အကြောင်းပြချက် ထည့်သွင်းပါ',
        variant: 'destructive',
      });
      return;
    }

    try {
      await reportPost.mutateAsync({
        postId: post.id,
        reason: reportReason.trim(),
      });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'Report ပေးပို့ပြီးပါပြီ။ Admin မှ စစ်ဆေးပေးပါမည်။',
      });
      setReportOpen(false);
      setReportReason('');
    } catch {
      toast({
        title: 'အမှား',
        description: 'Report ပေးပို့ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const formattedDate = format(new Date(post.created_at), 'yyyy-MM-dd');

  return (
    <Card className="glass hover:shadow-lg transition-all duration-300">
      <CardHeader className="pb-2">
        {/* User Info */}
        <div className="flex items-center gap-3 mb-3">
          <button
            onClick={handleUserClick}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Avatar className="h-10 w-10 border-2 border-primary/20">
              <AvatarImage src={post.user_avatar_url || undefined} alt={post.user_name} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {post.user_name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
              </AvatarFallback>
            </Avatar>
            <div className="text-left">
              <span className="flex items-center gap-1 font-medium hover:text-primary transition-colors">
                {post.user_name}
                {post.user_is_admin && (
                  <BadgeCheck className="h-4 w-4 text-blue-500 fill-blue-500/20" />
                )}
              </span>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                <span>{formattedDate}</span>
              </div>
            </div>
          </button>

          {/* Report & Delete Buttons */}
          <div className="ml-auto flex gap-1">
            {!isAdmin && (
              <Dialog open={reportOpen} onOpenChange={setReportOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Flag className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>ပို့စ် Report ပြုလုပ်ရန်</DialogTitle>
                    <DialogDescription>
                      ဤပို့စ်ကို Report ပြုလုပ်ရသည့် အကြောင်းပြချက် ထည့်သွင်းပါ
                    </DialogDescription>
                  </DialogHeader>
                  <Textarea
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="အကြောင်းပြချက်..."
                    rows={3}
                  />
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setReportOpen(false)}>
                      ပယ်ဖျက်ရန်
                    </Button>
                    <Button onClick={handleReport} disabled={reportPost.isPending}>
                      {reportPost.isPending ? 'ပို့နေသည်...' : 'Report ပို့ရန်'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}

            {isAdmin && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>ပို့စ်ဖျက်ရန်</AlertDialogTitle>
                    <AlertDialogDescription>
                      ဤပို့စ်ကို ဖျက်ရန် သေချာပါသလား?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>ပယ်ဖျက်ရန်</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deletePost.isPending ? 'ဖျက်နေသည်...' : 'ဖျက်ရန်'}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        {/* Post Content */}
        <div className="space-y-3">
          <div className="text-foreground">
            <p className={isExpanded ? '' : 'line-clamp-4'}>
              {post.content}
            </p>
            {post.content.length > 200 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-primary hover:underline mt-1 text-sm font-medium block"
              >
                {isExpanded ? 'ပြန်သိမ်းရန်' : '...ဆက်ဖတ်ရန်'}
              </button>
            )}
          </div>

          {post.description && (
            <p className="text-sm text-muted-foreground">{post.description}</p>
          )}

          {post.image_url && (
            <img
              src={post.image_url}
              alt="Post"
              className="rounded-lg max-h-96 w-full object-cover"
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Like & Comment Counts */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{convertToMyanmarNumber(post.likes_count)} likes</span>
          <span>{convertToMyanmarNumber(post.comments_count)} comments</span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 border-t border-b border-border py-2">
          <Button
            variant={post.user_has_liked ? 'default' : 'ghost'}
            size="sm"
            onClick={handleLike}
            disabled={toggleLike.isPending}
            className="flex-1"
          >
            <Heart className={`h-4 w-4 mr-2 ${post.user_has_liked ? 'fill-current' : ''}`} />
            Like
          </Button>

          <Collapsible open={showComments} onOpenChange={setShowComments}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="flex-1">
                <MessageCircle className="h-4 w-4 mr-2" />
                Comment
                {showComments ? (
                  <ChevronUp className="h-4 w-4 ml-1" />
                ) : (
                  <ChevronDown className="h-4 w-4 ml-1" />
                )}
              </Button>
            </CollapsibleTrigger>
          </Collapsible>
        </div>

        {/* Comments Section */}
        <Collapsible open={showComments} onOpenChange={setShowComments}>
          <CollapsibleContent>
            <CommentsSection post={post} />
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

function CreatePostDialog() {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const createPost = useCreateForumPost();
  const { user } = useAuth();
  const { toast } = useToast();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: 'အမှား',
        description: 'ဓာတ်ပုံဖိုင်သာ ရွေးချယ်ပါ',
        variant: 'destructive',
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'အမှား',
        description: 'ဖိုင်အရွယ်အစား 5MB ထက် မကျော်ရပါ',
        variant: 'destructive',
      });
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      toast({
        title: 'အမှား',
        description: 'ပို့စ်အကြောင်းအရာ ထည့်သွင်းပါ',
        variant: 'destructive',
      });
      return;
    }

    try {
      setUploading(true);
      let imageUrl: string | undefined;

      // Upload image if selected
      if (imageFile && user) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('forum-images')
          .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('forum-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      await createPost.mutateAsync({
        content: content.trim(),
        description: description.trim() || undefined,
        image_url: imageUrl,
      });

      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'ပို့စ်တင်ပြီးပါပြီ',
      });

      setContent('');
      setDescription('');
      handleRemoveImage();
      setOpen(false);
    } catch {
      toast({
        title: 'အမှား',
        description: 'တင်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <MessageSquarePlus className="h-4 w-4" />
          ပို့စ်တင်ရန်
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-primary" />
            ပို့စ်အသစ် တင်ရန်
          </DialogTitle>
          <DialogDescription>
            သင့်အတွေးအမြင်များကို မျှဝေပါ
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="content">အကြောင်းအရာ *</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="ဘာကို မျှဝေချင်ပါသလဲ..."
              rows={4}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">အသေးစိတ်ဖော်ပြချက် (Optional)</Label>
            <Input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ထပ်မံဖော်ပြချက်"
            />
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <Label>ဓာတ်ပုံထည့်ရန်</Label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              className="hidden"
            />
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="w-full max-h-48 object-cover rounded-lg"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2 h-8 w-8"
                  onClick={handleRemoveImage}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
              >
                <Image className="h-4 w-4 mr-2" />
                ဓာတ်ပုံရွေးရန်
              </Button>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              ပယ်ဖျက်ရန်
            </Button>
            <Button type="submit" disabled={createPost.isPending || uploading}>
              {(createPost.isPending || uploading) ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  တင်နေသည်...
                </>
              ) : (
                'တင်ရန်'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function SocialForum() {
  const { data: posts, isLoading } = useForumPosts();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="space-y-4 max-w-2xl mx-auto">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-72 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-semibold">ဖိုရမ်</h2>
        <CreatePostDialog />
      </div>

      {posts?.length === 0 ? (
        <Card className="glass max-w-2xl mx-auto">
          <CardContent className="py-12 text-center">
            <MessageSquarePlus className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">ပို့စ်များ မရှိသေးပါ</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4 max-w-2xl mx-auto">
          {posts?.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
