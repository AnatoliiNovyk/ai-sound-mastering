'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context'; 
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Waves, LogIn, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  // Автоматичний редірект для залогінених (Mock Auth працює миттєво)
  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    }
  }, [user, loading, router]);

  if (loading) {
     return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="w-full h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Waves className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-3xl">AuraMaster</CardTitle>
          <CardDescription>Увійдіть, щоб почати мастеринг (DEV MODE)</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Button 
              className="w-full" 
              onClick={signInWithGoogle}
              size="lg"
            >
              <LogIn className="mr-2 h-4 w-4" />
              Увійти (Mock Auth)
            </Button>
            
            <p className="text-xs text-center text-muted-foreground mt-4">
              Використовується тестовий вхід для розробки.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
