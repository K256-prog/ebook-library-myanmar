import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBookRequests, useCreateBookRequest, useToggleLike, useUpdateRequestStatus, useDeleteBookRequest, BookRequest } from '@/hooks/useBookRequests';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { Heart, MessageSquarePlus, Upload, User, Calendar, Trash2, BadgeCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

function convertToMyanmarNumber(num: number): string {
  const myanmarDigits = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'];
  return num.toString().split('').map(d => myanmarDigits[parseInt(d)] || d).join('');
}

function RequestCard({ request }: { request: BookRequest }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const toggleLike = useToggleLike();
  const updateStatus = useUpdateRequestStatus();
  const deleteRequest = useDeleteBookRequest();
  const [isExpanded, setIsExpanded] = useState(false);

  const handleUserClick = () => {
    navigate(`/user/${request.user_id}`);
  };

  const handleLike = async () => {
    try {
      await toggleLike.mutateAsync({
        requestId: request.id,
        hasLiked: request.user_has_liked,
      });
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'လုပ်ဆောင်မှု မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleUpload = async () => {
    try {
      await updateStatus.mutateAsync({
        requestId: request.id,
        status: 'uploaded',
      });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'အခြေအနေ ပြောင်းလဲပြီးပါပြီ',
      });
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'လုပ်ဆောင်မှု မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async () => {
    try {
      await deleteRequest.mutateAsync(request.id);
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'ပိုစ့် ဖျက်ပြီးပါပြီ',
      });
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'ဖျက်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const formattedDate = format(new Date(request.created_at), 'yyyy-MM-dd');

  return (
    <Card className="glass hover:glow transition-all duration-300">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg line-clamp-2">{request.book_name}</CardTitle>
          <div className="flex items-center gap-2 shrink-0">
            {request.status === 'uploaded' ? (
              <Badge className="bg-green-500 hover:bg-green-600 text-white">
                တင်ပေးပြီးပါပြီ
              </Badge>
            ) : (
              <Badge variant="secondary">
                စောင့်ဆိုင်းဆဲ
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {request.description && (
          <div className="text-sm text-muted-foreground">
            <p className={isExpanded ? '' : 'line-clamp-3'}>
              {request.description}
            </p>
            {request.description.length > 80 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-primary hover:underline mt-1 text-sm font-medium block"
              >
                {isExpanded ? 'ပြန်သိမ်းရန်' : '...ဆက်ဖတ်ရန်'}
              </button>
            )}
          </div>
        )}

        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {/* User Avatar - Clickable */}
          <button
            onClick={handleUserClick}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Avatar className="h-8 w-8 border-2 border-primary/20">
              <AvatarImage src={request.user_avatar_url || undefined} alt={request.user_name} />
              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                {request.user_name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
              </AvatarFallback>
            </Avatar>
            <span className="flex items-center gap-1 hover:text-primary transition-colors">
              {request.user_name}
              {request.user_is_admin && (
                <BadgeCheck className="h-4 w-4 text-blue-500 fill-blue-500/20" />
              )}
            </span>
          </button>
          <span className="text-muted-foreground/60">•</span>
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            <span className="text-xs">{formattedDate}</span>
          </div>
        </div>

        <p className="text-sm text-primary">
          ဤအကြောင်းအရာကို လူ {convertToMyanmarNumber(request.likes_count)} ဦးက ကြိုက်နှစ်သက်ခဲ့သည်
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={request.user_has_liked ? 'default' : 'outline'}
            size="sm"
            onClick={handleLike}
            disabled={toggleLike.isPending}
            className="flex-1 min-w-[120px]"
          >
            <Heart className={`h-4 w-4 mr-2 ${request.user_has_liked ? 'fill-current' : ''}`} />
            ကြိုက်နှစ်သက်ရန်
          </Button>

          {isAdmin && request.status !== 'uploaded' && (
            <Button
              size="sm"
              onClick={handleUpload}
              disabled={updateStatus.isPending}
              className="flex-1 min-w-[120px]"
            >
              <Upload className="h-4 w-4 mr-2" />
              တင်ပေးပြီး
            </Button>
          )}

          {isAdmin && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  size="sm"
                  className="flex-1 min-w-[100px]"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  ဖျက်ရန်
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>ပိုစ့်ဖျက်ရန်</AlertDialogTitle>
                  <AlertDialogDescription>
                    ဤပိုစ့်ကို ဖျက်ရန် သေချာပါသလား?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>ပယ်ဖျက်ရန်</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {deleteRequest.isPending ? 'ဖျက်နေသည်...' : 'ဖျက်ရန်'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function RequestFormDialog() {
  const [open, setOpen] = useState(false);
  const [bookName, setBookName] = useState('');
  const [description, setDescription] = useState('');
  const createRequest = useCreateBookRequest();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bookName.trim()) {
      toast({
        title: 'အမှား',
        description: 'စာအုပ်နာမည် ထည့်သွင်းပါ',
        variant: 'destructive',
      });
      return;
    }

    try {
      await createRequest.mutateAsync({
        book_name: bookName.trim(),
        description: description.trim() || undefined,
      });

      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'စာအုပ်တောင်းဆိုမှု တင်ပြီးပါပြီ',
      });

      setBookName('');
      setDescription('');
      setOpen(false);
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'တင်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <MessageSquarePlus className="h-4 w-4" />
          စာအုပ်တောင်းဆိုရန်
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquarePlus className="h-5 w-5 text-primary" />
            စာအုပ်တောင်းဆိုရန်
          </DialogTitle>
          <DialogDescription>
            သင်ဖတ်ချင်သော စာအုပ်ကို တောင်းဆိုပါ
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="book-name">စာအုပ်နာမည် *</Label>
            <Input
              id="book-name"
              value={bookName}
              onChange={(e) => setBookName(e.target.value)}
              placeholder="စာအုပ်နာမည် ထည့်ပါ"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">အကြောင်းအရာ</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="အသေးစိတ် ရေးသားပါ (စာရေးဆရာအမည်၊ စာအုပ်အကြောင်း စသည်)"
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              ပယ်ဖျက်ရန်
            </Button>
            <Button type="submit" disabled={createRequest.isPending}>
              {createRequest.isPending ? 'တင်နေသည်...' : 'တင်ရန်'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function BookRequestForum() {
  const { data: requests, isLoading } = useBookRequests();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-xl font-semibold">စာအုပ်တောင်းဆိုချက်များ</h2>
        <RequestFormDialog />
      </div>

      {requests?.length === 0 ? (
        <Card className="glass">
          <CardContent className="py-12 text-center">
            <MessageSquarePlus className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">တောင်းဆိုချက် မရှိသေးပါ</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {requests?.map((request) => (
            <RequestCard key={request.id} request={request} />
          ))}
        </div>
      )}
    </div>
  );
}
