import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X, MessageSquarePlus, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function FloatingActionButton() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleRequestClick = () => {
    setIsOpen(false);
    navigate('/forum');
  };

  const handleTelegramClick = () => {
    setIsOpen(false);
    window.open('https://t.me/Vincent69Qt', '_blank');
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse items-center gap-3">
      {/* Main FAB Button */}
      <Button
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-14 w-14 rounded-full shadow-lg transition-all duration-300",
          isOpen && "rotate-45 bg-destructive hover:bg-destructive/90"
        )}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
      </Button>

      {/* Expandable Options */}
      <div className={cn(
        "flex flex-col items-center gap-3 transition-all duration-300",
        isOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      )}>
        {/* Request Book Button */}
        <Button
          size="icon"
          onClick={handleRequestClick}
          className="h-12 w-12 rounded-full shadow-md bg-primary hover:bg-primary/90"
          title="စာအုပ်တောင်းဆိုရန်"
        >
          <MessageSquarePlus className="h-5 w-5" />
        </Button>

        {/* Telegram Button */}
        <Button
          size="icon"
          variant="secondary"
          onClick={handleTelegramClick}
          className="h-12 w-12 rounded-full shadow-md"
          title="Admin သို့ဆက်သွယ်ရန်"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>

      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-background/50 -z-10" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
