import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { usePublicProfile, usePublicUserPosts } from '@/hooks/usePublicProfile';
import { useFollowStatus, useFollowCounts, useFollow, useUnfollow } from '@/hooks/useFollows';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, User, MessageSquare, Heart, BadgeCheck, UserPlus, UserMinus, Mail } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function UserProfile() {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();

  // Hooks must be called before any conditional returns
  const { data: profile, isLoading: profileLoading } = usePublicProfile(userId);
  const { data: userPosts, isLoading: postsLoading } = usePublicUserPosts(userId);
  const { data: isFollowing, isLoading: followStatusLoading } = useFollowStatus(userId);
  const { data: followCounts } = useFollowCounts(userId);
  const follow = useFollow();
  const unfollow = useUnfollow();

  // If viewing own profile, redirect to /profile
  useEffect(() => {
    if (userId === user?.id) {
      navigate('/profile', { replace: true });
    }
  }, [userId, user?.id, navigate]);

  const handleFollow = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    try {
      if (isFollowing) {
        await unfollow.mutateAsync(userId!);
        toast.success('Unfollowed successfully');
      } else {
        await follow.mutateAsync(userId!);
        toast.success('Followed successfully');
      }
    } catch (error) {
      toast.error('Failed to update follow status');
    }
  };

  const handleMessage = () => {
    if (!user) {
      navigate('/auth');
      return;
    }
    navigate(`/messages?user=${userId}`);
  };

  // Status badge no longer needed for general forum posts

  // Show loading while redirecting or if no userId
  if (!userId || userId === user?.id) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Skeleton className="h-32 w-32 rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-bold">ပရိုဖိုင်</h1>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 max-w-3xl">
        {/* Profile Card - Public View (No email, no joined date) */}
        <Card className="glass mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Avatar */}
              <div className="relative">
                <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-primary/20">
                  <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.full_name || 'User'} />
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl">
                    {profile?.full_name?.charAt(0)?.toUpperCase() || <User className="h-10 w-10" />}
                  </AvatarFallback>
                </Avatar>
              </div>

              {/* User Info - Only name and admin badge */}
              <div className="flex-1 text-center sm:text-left space-y-3">
                {profileLoading ? (
                  <>
                    <Skeleton className="h-8 w-48 mx-auto sm:mx-0" />
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-center sm:justify-start gap-2">
                      <h2 className="text-2xl font-bold">{profile?.full_name || 'အမည်မသိ'}</h2>
                      {profile?.is_admin && (
                        <BadgeCheck className="h-6 w-6 text-blue-500 fill-blue-500/20" />
                      )}
                    </div>
                    
                    {/* Follower counts */}
                    <div className="flex items-center justify-center sm:justify-start gap-4 text-sm text-muted-foreground">
                      <span><strong className="text-foreground">{followCounts?.followers || 0}</strong> followers</span>
                      <span><strong className="text-foreground">{followCounts?.following || 0}</strong> following</span>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center justify-center sm:justify-start gap-2 pt-2">
                      <Button
                        onClick={handleFollow}
                        disabled={follow.isPending || unfollow.isPending || followStatusLoading}
                        variant={isFollowing ? "outline" : "default"}
                        size="sm"
                      >
                        {isFollowing ? (
                          <>
                            <UserMinus className="h-4 w-4 mr-1" />
                            Unfollow
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-4 w-4 mr-1" />
                            Follow
                          </>
                        )}
                      </Button>
                      <Button onClick={handleMessage} variant="outline" size="sm">
                        <Mail className="h-4 w-4 mr-1" />
                        Message
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Posts Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            ပို့စ်များ
          </h3>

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
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="glass">
              <CardContent className="py-12 text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">ပို့စ်များ မရှိသေးပါ</p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
