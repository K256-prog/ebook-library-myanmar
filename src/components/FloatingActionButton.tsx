import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function FloatingActionButton() {
  const navigate = useNavigate();

  return (
    <Button
      size="icon"
      onClick={() => navigate('/forum')}
      className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg"
      title="စာအုပ်တောင်းဆိုရန်"
    >
      <Plus className="h-6 w-6" />
    </Button>
  );
}
