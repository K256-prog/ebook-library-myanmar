import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminUsers, useBanUser, useResetUserPassword, useDeleteUser } from '@/hooks/useUsers';
import { useBooks, useCreateBook, useDeleteBook, useUpdateBook } from '@/hooks/useBooks';
import { Tables } from '@/integrations/supabase/types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
} from '@/components/ui/alert-dialog';

type Book = Tables<'books'>;
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { 
  BookOpen, Users, Upload, ArrowLeft, Trash2, Ban, CheckCircle,
  Calendar, Mail, User, Pencil, KeyRound, Eye, EyeOff, Search
} from 'lucide-react';
import { format } from 'date-fns';

function ResetPasswordDialog({ 
  user, 
  open, 
  onClose 
}: { 
  user: { id: string; full_name: string | null } | null; 
  open: boolean; 
  onClose: () => void 
}) {
  const { toast } = useToast();
  const resetPassword = useResetUserPassword();
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newPassword) return;

    try {
      await resetPassword.mutateAsync({ userId: user.id, newPassword });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'စကားဝှက် ပြောင်းလဲပြီးပါပြီ',
      });
      setNewPassword('');
      onClose();
    } catch (error) {
      toast({
        title: 'အမှား',
        description: error instanceof Error ? error.message : 'စကားဝှက် ပြောင်းလဲရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            စကားဝှက်ပြင်ရန်
          </DialogTitle>
          <DialogDescription>
            {user?.full_name || 'အသုံးပြုသူ'} အတွက် စကားဝှက်အသစ် သတ်မှတ်ပါ
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">စကားဝှက်အသစ်</Label>
            <div className="relative">
              <Input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="စကားဝှက်အသစ် (အနည်းဆုံး ၆ လုံး)"
                required
                minLength={6}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              ပယ်ဖျက်ရန်
            </Button>
            <Button type="submit" disabled={resetPassword.isPending}>
              {resetPassword.isPending ? 'သိမ်းဆည်းနေသည်...' : 'သိမ်းဆည်းရန်'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UsersTable() {
  const { data: users, isLoading } = useAdminUsers();
  const banUser = useBanUser();
  const deleteUser = useDeleteUser();
  const { toast } = useToast();
  const [resetPasswordUser, setResetPasswordUser] = useState<{ id: string; full_name: string | null } | null>(null);
  const [deleteUserTarget, setDeleteUserTarget] = useState<{ id: string; full_name: string | null } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Filter users by name or email
  const filteredUsers = users?.filter((user) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const nameMatch = user.full_name?.toLowerCase().includes(query);
    const emailMatch = user.email?.toLowerCase().includes(query);
    return nameMatch || emailMatch;
  });

  const handleBan = async (userId: string, isBanned: boolean) => {
    try {
      await banUser.mutateAsync({ userId, banned: !isBanned });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: isBanned ? 'အသုံးပြုခွင့် ပြန်ပေးပြီးပါပြီ' : 'အကောင့်ပိတ်ထားပါပြီ',
      });
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'လုပ်ဆောင်မှု မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return;
    try {
      await deleteUser.mutateAsync(deleteUserTarget.id);
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'အကောင့် ဖျက်ပြီးပါပြီ',
      });
      setDeleteUserTarget(null);
    } catch (error) {
      toast({
        title: 'အမှား',
        description: error instanceof Error ? error.message : 'အကောင့် ဖျက်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  return (
    <>
      <ResetPasswordDialog
        user={resetPasswordUser}
        open={!!resetPasswordUser}
        onClose={() => setResetPasswordUser(null)}
      />

      {/* Delete User Confirmation Dialog */}
      <AlertDialog open={!!deleteUserTarget} onOpenChange={(open) => !open && setDeleteUserTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>အကောင့် ဖျက်ရန်</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteUserTarget?.full_name || 'ဤအသုံးပြုသူ'} ၏ အကောင့်ကို အပြီးအပိုင် ဖျက်ရန် သေချာပါသလား? ဤလုပ်ဆောင်ချက်ကို ပြန်လည် မရနိုင်ပါ။
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ပယ်ဖျက်ရန်</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteUser.isPending ? 'ဖျက်နေသည်...' : 'ဖျက်ရန်'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="အမည် (သို့မဟုတ်) Gmail ဖြင့် ရှာဖွေရန်"
            className="pl-10 h-12 text-base bg-background/50 border-border/50 focus:border-primary"
          />
        </div>
      </div>
      
      {/* Mobile View */}
      <div className="block md:hidden space-y-4">
        {filteredUsers?.map((user) => {
          const isBanned = user.role === 'banned';
          return (
            <Card key={user.id} className="glass">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{user.full_name || 'အမည်မသိ'}</span>
                  </div>
                  {user.user_role === 'admin' ? (
                    <Badge className="bg-primary">Admin</Badge>
                  ) : isBanned ? (
                    <Badge variant="destructive">ပိတ်ထားသည်</Badge>
                  ) : (
                    <Badge variant="secondary">User</Badge>
                  )}
                </div>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span className="truncate">{user.email || '-'}</span>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>{user.birthday || '-'}</span>
                </div>

                {user.user_role !== 'admin' && (
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => setResetPasswordUser({ id: user.id, full_name: user.full_name })}
                      >
                        <KeyRound className="h-4 w-4 mr-1" />
                        စကားဝှက်ပြင်ရန်
                      </Button>
                      <Button
                        variant={isBanned ? 'outline' : 'secondary'}
                        size="sm"
                        className="flex-1"
                        onClick={() => handleBan(user.id, isBanned)}
                      >
                        {isBanned ? (
                          <>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            ပြန်ဖွင့်ရန်
                          </>
                        ) : (
                          <>
                            <Ban className="h-4 w-4 mr-1" />
                            ပိတ်ရန်
                          </>
                        )}
                      </Button>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full"
                      onClick={() => setDeleteUserTarget({ id: user.id, full_name: user.full_name })}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      အကောင့်ဖျက်ရန်
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
        {!filteredUsers?.length && (
          <Card className="glass">
            <CardContent className="py-8 text-center text-muted-foreground">
              {searchQuery ? 'ရှာဖွေမှု ရလဒ် မရှိပါ' : 'အသုံးပြုသူ မရှိသေးပါ'}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Desktop View */}
      <div className="hidden md:block rounded-lg border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>နာမည်</TableHead>
              <TableHead>Gmail</TableHead>
              <TableHead>မွေးနေ့</TableHead>
              <TableHead>အဆင့်အတန်း</TableHead>
              <TableHead className="text-right">လုပ်ဆောင်ချက်များ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers?.map((user) => {
              const isBanned = user.role === 'banned';
              return (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      {user.full_name || 'အမည်မသိ'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      {user.email || '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {user.birthday || '-'}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.user_role === 'admin' ? (
                      <Badge className="bg-primary">Admin</Badge>
                    ) : isBanned ? (
                      <Badge variant="destructive">ပိတ်ထားသည်</Badge>
                    ) : (
                      <Badge variant="secondary">User</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {user.user_role !== 'admin' && (
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setResetPasswordUser({ id: user.id, full_name: user.full_name })}
                        >
                          <KeyRound className="h-4 w-4 mr-1" />
                          စကားဝှက်ပြင်ရန်
                        </Button>
                        <Button
                          variant={isBanned ? 'outline' : 'secondary'}
                          size="sm"
                          onClick={() => handleBan(user.id, isBanned)}
                        >
                          {isBanned ? (
                            <>
                              <CheckCircle className="h-4 w-4 mr-1" />
                              ပြန်ဖွင့်ရန်
                            </>
                          ) : (
                            <>
                              <Ban className="h-4 w-4 mr-1" />
                              ပိတ်ရန်
                            </>
                          )}
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteUserTarget({ id: user.id, full_name: user.full_name })}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          ဖျက်ရန်
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
            {!filteredUsers?.length && (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  {searchQuery ? 'ရှာဖွေမှု ရလဒ် မရှိပါ' : 'အသုံးပြုသူ မရှိသေးပါ'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

function BookUploadForm() {
  const { toast } = useToast();
  const createBook = useCreateBook();
  const [isLoading, setIsLoading] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  
  const [form, setForm] = useState({
    title: '',
    author: '',
    category: '',
    description: '',
    drive_link: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.title.trim()) {
      toast({
        title: 'အမှား',
        description: 'စာအုပ်အမည် ထည့်သွင်းပါ',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);

    try {
      let coverUrl = null;

      // Upload cover image if provided
      if (coverFile) {
        const fileExt = coverFile.name.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `covers/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('Book covers')
          .upload(filePath, coverFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from('Book covers')
          .getPublicUrl(filePath);

        coverUrl = urlData.publicUrl;
      }

      await createBook.mutateAsync({
        ...form,
        cover_url: coverUrl,
      });

      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'စာအုပ် တင်ပြီးပါပြီ',
      });

      // Reset form
      setForm({ title: '', author: '', category: '', description: '', drive_link: '' });
      setCoverFile(null);
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: 'အမှား',
        description: 'စာအုပ် တင်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }

    setIsLoading(false);
  };

  return (
    <Card className="glass">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5 text-primary" />
          စာအုပ်အသစ် တင်ရန်
        </CardTitle>
        <CardDescription>စာအုပ်အချက်အလက်များ ဖြည့်သွင်းပါ</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="title">စာအုပ်အမည် *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="စာအုပ်အမည်"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="author">စာရေးဆရာ</Label>
              <Input
                id="author"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="စာရေးဆရာအမည်"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">အမျိုးအစား</Label>
              <Input
                id="category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="ဝတ္ထု၊ ကဗျာ၊ သုတစာပေ"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cover">မျက်နှာဖုံးပုံ</Label>
              <Input
                id="cover"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="drive_link">Google Drive လင့်ခ်</Label>
            <Input
              id="drive_link"
              value={form.drive_link}
              onChange={(e) => setForm({ ...form, drive_link: e.target.value })}
              placeholder="https://drive.google.com/file/d/..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">အကြောင်းအရာ</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="စာအုပ်အကြောင်း အကျဉ်းချုပ်"
              rows={3}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? 'တင်နေသည်...' : 'စာအုပ်တင်မည်'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function EditBookModal({ book, open, onClose }: { book: Book | null; open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const updateBook = useUpdateBook();
  const [form, setForm] = useState({
    title: '',
    author: '',
    category: '',
    description: '',
    drive_link: '',
  });

  useState(() => {
    if (book) {
      setForm({
        title: book.title || '',
        author: book.author || '',
        category: book.category || '',
        description: book.description || '',
        drive_link: book.drive_link || '',
      });
    }
  });

  // Update form when book changes
  const handleOpen = () => {
    if (book) {
      setForm({
        title: book.title || '',
        author: book.author || '',
        category: book.category || '',
        description: book.description || '',
        drive_link: book.drive_link || '',
      });
    }
  };

  if (open && book && form.title !== book.title && form.title === '') {
    handleOpen();
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!book) return;

    try {
      await updateBook.mutateAsync({
        id: book.id,
        ...form,
      });
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'စာအုပ် ပြင်ဆင်ပြီးပါပြီ',
      });
      onClose();
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'စာအုပ် ပြင်ဆင်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="h-5 w-5 text-primary" />
            စာအုပ်ပြန်ပြင်ရန်
          </DialogTitle>
          <DialogDescription>
            စာအုပ်အချက်အလက်များကို ပြင်ဆင်ပါ
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-title">စာအုပ်အမည် *</Label>
            <Input
              id="edit-title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="စာအုပ်အမည်"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-author">စာရေးဆရာ</Label>
            <Input
              id="edit-author"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              placeholder="စာရေးဆရာအမည်"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-category">အမျိုးအစား</Label>
            <Input
              id="edit-category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="ဝတ္ထု၊ ကဗျာ၊ သုတစာပေ"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-description">အကြောင်းအရာ</Label>
            <Textarea
              id="edit-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="စာအုပ်အကြောင်း အကျဉ်းချုပ်"
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-drive_link">Google Drive လင့်ခ်</Label>
            <Input
              id="edit-drive_link"
              value={form.drive_link}
              onChange={(e) => setForm({ ...form, drive_link: e.target.value })}
              placeholder="https://drive.google.com/file/d/..."
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              ပယ်ဖျက်ရန်
            </Button>
            <Button type="submit" disabled={updateBook.isPending}>
              {updateBook.isPending ? 'ပြင်ဆင်နေသည်...' : 'သိမ်းဆည်းရန်'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteBookDialog({ book, open, onClose, onConfirm }: { 
  book: Book | null; 
  open: boolean; 
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>စာအုပ်ဖျက်မည်</AlertDialogTitle>
          <AlertDialogDescription>
            "{book?.title}" စာအုပ်ကို ဖျက်မှာ သေချာပါသလား? ဤလုပ်ဆောင်ချက်ကို ပြန်ပြင်၍ မရပါ။
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>ပယ်ဖျက်ရန်</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
            ဖျက်မည်
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BooksManagement() {
  const { data: books, isLoading } = useBooks();
  const deleteBook = useDeleteBook();
  const { toast } = useToast();
  
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [deletingBook, setDeletingBook] = useState<Book | null>(null);

  const handleDelete = async () => {
    if (!deletingBook) return;

    try {
      await deleteBook.mutateAsync(deletingBook.id);
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'စာအုပ် ဖျက်ပြီးပါပြီ',
      });
      setDeletingBook(null);
    } catch (error) {
      toast({
        title: 'အမှား',
        description: 'စာအုပ် ဖျက်ရန် မအောင်မြင်ပါ',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <BookUploadForm />
      
      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            စာအုပ်စီမံခန့်ခွဲမှု ({books?.length || 0})
          </CardTitle>
          <CardDescription>
            စာအုပ်များကို ပြင်ဆင်ခြင်း၊ ဖျက်ခြင်း ပြုလုပ်နိုင်ပါသည်
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>မျက်နှာဖုံး</TableHead>
                  <TableHead>စာအုပ်အမည်</TableHead>
                  <TableHead>စာရေးဆရာ</TableHead>
                  <TableHead>အမျိုးအစား</TableHead>
                  <TableHead className="text-right">လုပ်ဆောင်ချက်</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {books?.map((book) => (
                  <TableRow key={book.id}>
                    <TableCell>
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="w-12 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-16 bg-secondary rounded flex items-center justify-center">
                          <BookOpen className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{book.title}</TableCell>
                    <TableCell>{book.author || '-'}</TableCell>
                    <TableCell>
                      {book.category && <Badge variant="outline">{book.category}</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingBook(book)}
                        >
                          <Pencil className="h-4 w-4 mr-1" />
                          ပြင်ရန်
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeletingBook(book)}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          ဖျက်ရန်
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {!books?.length && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      စာအုပ် မရှိသေးပါ
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Modal */}
      <EditBookModal 
        book={editingBook} 
        open={!!editingBook} 
        onClose={() => setEditingBook(null)} 
      />

      {/* Delete Confirmation */}
      <DeleteBookDialog
        book={deletingBook}
        open={!!deletingBook}
        onClose={() => setDeletingBook(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}

export default function Admin() {
  const navigate = useNavigate();
  const { isAdmin, loading } = useAuth();

  // Redirect if not admin
  if (!loading && !isAdmin) {
    navigate('/');
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">လုပ်ဆောင်နေသည်...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-primary" />
                <h1 className="text-xl font-bold">စီမံခန့်ခွဲမှု</h1>
              </div>
            </div>
            <Badge className="bg-primary">Admin</Badge>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs defaultValue="books" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mb-6">
            <TabsTrigger value="books" className="flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              စာအုပ်များ
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              အသုံးပြုသူများ
            </TabsTrigger>
          </TabsList>

          <TabsContent value="books" className="animate-fade-in">
            <BooksManagement />
          </TabsContent>

          <TabsContent value="users" className="animate-fade-in">
            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  အသုံးပြုသူစာရင်း
                </CardTitle>
                <CardDescription>
                  အသုံးပြုသူများကို စီမံခန့်ခွဲပါ
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UsersTable />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
