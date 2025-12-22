import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { BookOpen, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

const emailSchema = z.string().email().refine(email => email.endsWith('@gmail.com'), {
  message: 'Gmail အီးမေးလ်သာ အသုံးပြုနိုင်ပါသည်',
});

const passwordSchema = z.string().min(6, 'စကားဝှက် အနည်းဆုံး ၆ လုံး ရှိရမည်');

// Generate arrays for date selectors
const days = Array.from({ length: 31 }, (_, i) => i + 1);
const months = [
  { value: '01', label: 'ဇန်နဝါရီ' },
  { value: '02', label: 'ဖေဖော်ဝါရီ' },
  { value: '03', label: 'မတ်' },
  { value: '04', label: 'ဧပြီ' },
  { value: '05', label: 'မေ' },
  { value: '06', label: 'ဇွန်' },
  { value: '07', label: 'ဇူလိုင်' },
  { value: '08', label: 'သြဂုတ်' },
  { value: '09', label: 'စက်တင်ဘာ' },
  { value: '10', label: 'အောက်တိုဘာ' },
  { value: '11', label: 'နိုဝင်ဘာ' },
  { value: '12', label: 'ဒီဇင်ဘာ' },
];
const years = Array.from({ length: 76 }, (_, i) => 2025 - i);

export default function Auth() {
  const navigate = useNavigate();
  const { user, signIn, signUp } = useAuth();
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  // Birthday dropdowns
  const [birthDay, setBirthDay] = useState('');
  const [birthMonth, setBirthMonth] = useState('');
  const [birthYear, setBirthYear] = useState('');
  
  // Password visibility
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      emailSchema.parse(loginEmail);
      passwordSchema.parse(loginPassword);
    } catch (err) {
      if (err instanceof z.ZodError) {
        toast({
          title: 'အမှား',
          description: err.errors[0].message,
          variant: 'destructive',
        });
        setIsLoading(false);
        return;
      }
    }

    const { error } = await signIn(loginEmail, loginPassword);
    
    if (error) {
      let message = 'ဝင်ရောက်ရန် မအောင်မြင်ပါ';
      if (error.message.includes('Invalid login credentials')) {
        message = 'အီးမေးလ် သို့မဟုတ် စကားဝှက် မှားယွင်းနေပါသည်';
      }
      toast({
        title: 'အမှား',
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'ကြိုဆိုပါတယ်!',
      });
      navigate('/');
    }
    
    setIsLoading(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      emailSchema.parse(signupEmail);
      passwordSchema.parse(signupPassword);
      
      if (!fullName.trim()) {
        throw new Error('အမည် ထည့်သွင်းပါ');
      }
      if (!birthDay || !birthMonth || !birthYear) {
        throw new Error('မွေးနေ့ ထည့်သွင်းပါ');
      }

      // Check if name is already taken
      const { data: existingUser } = await supabase
        .from('profiles')
        .select('id')
        .ilike('full_name', fullName.trim())
        .maybeSingle();

      if (existingUser) {
        throw new Error('ဤအမည်ကို အခြားသူတစ်ဦးက အသုံးပြုနေပြီးဖြစ်ပါသည်');
      }
    } catch (err) {
      const message = err instanceof z.ZodError ? err.errors[0].message : (err as Error).message;
      toast({
        title: 'အမှား',
        description: message,
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    // Format birthday as YYYY-MM-DD
    const birthday = `${birthYear}-${birthMonth}-${birthDay.padStart(2, '0')}`;
    const { error } = await signUp(signupEmail, signupPassword, fullName, birthday);
    
    if (error) {
      let message = 'အကောင့် ဖန်တီးရန် မအောင်မြင်ပါ';
      if (error.message.includes('already registered')) {
        message = 'ဤအီးမေးလ်ဖြင့် အကောင့်ရှိပြီးသားဖြစ်ပါသည်';
      }
      toast({
        title: 'အမှား',
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({
        title: 'အောင်မြင်ပါသည်',
        description: 'အကောင့် ဖန်တီးပြီးပါပြီ!',
      });
      navigate('/');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-secondary/20">
      <div className="w-full max-w-md animate-fade-in">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <BookOpen className="h-10 w-10 text-primary" />
            <h1 className="text-3xl font-bold text-gradient">စာအုပ်တိုက်</h1>
          </div>
        </div>

        <Card className="glass">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">ကြိုဆိုပါတယ်</CardTitle>
            <CardDescription>သင့်အကောင့်ဖြင့် ဝင်ရောက်ပါ</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="login">ဝင်ရောက်ရန်</TabsTrigger>
                <TabsTrigger value="signup">အကောင့်ဖွင့်ရန်</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Gmail</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        placeholder="example@gmail.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="pl-12"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">စကားဝှက်</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type={showLoginPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="pl-12 pr-12"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'ခဏစောင့်ပါ...' : 'ဝင်ရောက်မည်'}
                  </Button>
                </form>
                
                <div className="mt-4 text-center">
                  <a
                    href="https://t.me/Vincent69Qt"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline"
                  >
                    Password မေ့လျင်adminဆီဆက်သွယ်ရန်
                  </a>
                </div>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name">အမည်အပြည့်အစုံ</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-name"
                        type="text"
                        placeholder="သင့်အမည်"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="pl-12"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Gmail</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-email"
                        type="email"
                        placeholder="example@gmail.com"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        className="pl-12"
                        required
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">စကားဝှက်</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="signup-password"
                        type={showSignupPassword ? 'text' : 'password'}
                        placeholder="အနည်းဆုံး ၆ လုံး"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        className="pl-12 pr-12"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showSignupPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>မွေးနေ့</Label>
                    <div className="grid grid-cols-3 gap-2">
                      <Select value={birthDay} onValueChange={setBirthDay}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="နေ့" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border z-50">
                          {days.map((day) => (
                            <SelectItem key={day} value={day.toString()}>
                              {day}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={birthMonth} onValueChange={setBirthMonth}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="လ" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border z-50">
                          {months.map((month) => (
                            <SelectItem key={month.value} value={month.value}>
                              {month.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={birthYear} onValueChange={setBirthYear}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="နှစ်" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border z-50 max-h-[200px]">
                          {years.map((year) => (
                            <SelectItem key={year} value={year.toString()}>
                              {year}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? 'ခဏစောင့်ပါ...' : 'အကောင့်ဖွင့်မည်'}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}