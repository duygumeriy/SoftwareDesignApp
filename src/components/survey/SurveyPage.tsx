import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useStore } from '@/store/useStore';
import { motion } from 'framer-motion';
import { toast } from '@/hooks/use-toast';
import { Star, Send, MessageSquare } from 'lucide-react';

export const SurveyPage: React.FC = () => {
  const { submitSurvey } = useStore();
  const [satisfaction, setSatisfaction] = useState<number>(5);
  const [problems, setProblems] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const problemOptions = [
    { id: 'crowded', label: 'Aşırı kalabalık' },
    { id: 'delay', label: 'Gecikmeler' },
    { id: 'dirty', label: 'Temizlik sorunu' },
    { id: 'noise', label: 'Gürültü' },
    { id: 'temperature', label: 'Sıcaklık sorunu' },
    { id: 'safety', label: 'Güvenlik endişesi' },
    { id: 'accessibility', label: 'Erişilebilirlik' },
    { id: 'information', label: 'Bilgilendirme eksikliği' },
  ];

  const handleProblemChange = (problemId: string, checked: boolean) => {
    if (checked) {
      setProblems([...problems, problemId]);
    } else {
      setProblems(problems.filter(p => p !== problemId));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      submitSurvey(satisfaction, problems, suggestions);
      toast({
        title: "Teşekkürler!",
        description: "Anket yanıtınız başarıyla kaydedildi",
      });
      
      // Reset form
      setSatisfaction(5);
      setProblems([]);
      setSuggestions('');
    } catch (error) {
      toast({
        title: "Hata",
        description: "Anket gönderilirken bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Kullanıcı Anketi</h1>
        <p className="text-muted-foreground mt-2">
          Tramvay deneyiminizi değerlendirin ve önerilerinizi paylaşın
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <MessageSquare className="h-5 w-5" />
                <span>Anket Formu</span>
              </CardTitle>
              <CardDescription>
                Lütfen tramvay hizmetleri hakkındaki görüşlerinizi paylaşın
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-3">
                  <Label className="text-base">Genel memnuniyet düzeyiniz nedir?</Label>
                  <RadioGroup 
                    value={satisfaction.toString()} 
                    onValueChange={(value) => setSatisfaction(parseInt(value))}
                    className="flex flex-col space-y-2"
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <div key={rating} className="flex items-center space-x-2">
                        <RadioGroupItem value={rating.toString()} id={`rating-${rating}`} />
                        <Label htmlFor={`rating-${rating}`} className="flex items-center space-x-2">
                          <div className="flex">
                            {Array.from({ length: 5 }, (_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                          <span>
                            {rating === 1 && 'Çok Memnun Değilim'}
                            {rating === 2 && 'Memnun Değilim'}
                            {rating === 3 && 'Kararsızım'}
                            {rating === 4 && 'Memnunum'}
                            {rating === 5 && 'Çok Memnunum'}
                          </span>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                <div className="space-y-3">
                  <Label className="text-base">Hangi sorunlarla karşılaştınız? (Birden fazla seçenek işaretleyebilirsiniz)</Label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {problemOptions.map((problem) => (
                      <div key={problem.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={problem.id}
                          checked={problems.includes(problem.id)}
                          onCheckedChange={(checked) => 
                            handleProblemChange(problem.id, checked as boolean)
                          }
                        />
                        <Label htmlFor={problem.id} className="text-sm">
                          {problem.label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="suggestions" className="text-base">
                    Önerileriniz ve yorumlarınız
                  </Label>
                  <Textarea
                    id="suggestions"
                    placeholder="Tramvay hizmetlerini nasıl geliştirebiliriz? Önerilerinizi paylaşın..."
                    value={suggestions}
                    onChange={(e) => setSuggestions(e.target.value)}
                    className="min-h-[120px] resize-none"
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <Send className="h-4 w-4 mr-2" />
                  {isSubmitting ? "Gönderiliyor..." : "Anketi Gönder"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          <Card>
            <CardHeader>
              <CardTitle>Neden Önemli?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p>
                Görüşleriniz tramvay hizmetlerinin kalitesini artırmak için çok değerlidir.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Hizmet kalitesini iyileştiriyoruz</li>
                <li>Yolcu deneyimini optimize ediyoruz</li>
                <li>Gelecek planlamaları yapıyoruz</li>
                <li>Sorunları öncelik sırasına koyuyoruz</li>
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>İstatistikler</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm">Toplam Katılımcı</span>
                <span className="font-medium">1,247</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Ortalama Puan</span>
                <span className="font-medium">4.2/5</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Bu Ay</span>
                <span className="font-medium">189</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
};