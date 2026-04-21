import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Info } from 'lucide-react';

export const ReliabilityExplanation: React.FC = () => {
  return (
    <Card className="bg-muted/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Info className="h-4 w-4" />
          Model Açıklaması
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm text-muted-foreground space-y-3">
        <p>
          <strong>Ortalama Mutlak Hata (MAE):</strong> Tahminlerin gerçek değerlerden ortalama ne kadar saptığını gösterir. Düşük MAE, daha isabetli tahmin anlamına gelir.
        </p>
        <p>
          <strong>Kök Ortalama Kare Hata (RMSE):</strong> Büyük hataları daha fazla cezalandırır. Aşırı yüksek veya düşük tahminler RMSE'yi artırır.
        </p>
        <p>
          <strong>Güven seviyesi:</strong> Durak veya saat bazında MAE'nin ortalama yolcu sayısına oranına göre hesaplanır. Yoğun saatlerde veya düşük hacimli duraklarda tahmin zorlaşabilir; bu nedenle bazı dönemlerde hata oranı daha yüksek görünebilir.
        </p>
      </CardContent>
    </Card>
  );
};
