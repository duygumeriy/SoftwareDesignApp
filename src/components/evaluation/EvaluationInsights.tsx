import React from 'react';
import type { ModelEvaluationPayload } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lightbulb } from 'lucide-react';

export interface EvaluationInsightsProps {
  data: ModelEvaluationPayload | null;
}

export const EvaluationInsights: React.FC<EvaluationInsightsProps> = ({ data }) => {
  if (!data) return null;

  const { summary, peakHourMetrics, bestStations } = data;
  const insights: string[] = [];

  if (bestStations.length > 0) {
    const names = bestStations.map((s) => s.stationName).slice(0, 3).join(', ');
    insights.push(`Model belirli duraklarda güçlü performans gösteriyor (örn. ${names}).`);
  }

  if (peakHourMetrics?.peakHarderThanOffPeak === true) {
    insights.push('Yoğun saatlerde (sabah/akşam) hata oranı artıyor.');
  } else if (peakHourMetrics?.peak && peakHourMetrics?.offPeak) {
    insights.push('Yoğun ve sakin saatlerde benzer hata seviyeleri gözleniyor.');
  }

  const highUnder = data.stationMetrics.filter((s) => s.errorBias < -30);
  if (highUnder.length > 3) {
    insights.push('Bazı duraklarda sistematik düşük tahmin (model gerçeğin altında tahmin ediyor) gözleniyor.');
  }
  if (data.stationMetrics.some((s) => s.errorBias > 30)) {
    insights.push('Bazı duraklarda tahminler ortalamadan yüksek; model aşırı tahmin yapıyor olabilir.');
  }

  if (insights.length === 0) {
    insights.push('Doğrulama metrikleri yüklendi. Durak ve saat bazlı tablolardan detayları inceleyebilirsiniz.');
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Lightbulb className="h-4 w-4" />
          Tahmin Güvenilirliği Özeti
        </CardTitle>
      </CardHeader>
      <CardContent className="text-sm space-y-2">
        <p className="text-muted-foreground">
          Genel MAE: <strong className="text-foreground">{summary.mae.toFixed(1)}</strong>, RMSE: <strong className="text-foreground">{summary.rmse.toFixed(1)}</strong> — Doğrulama örnek sayısı: {summary.validationSize.toLocaleString('tr-TR')}.
        </p>
        <ul className="list-disc list-inside space-y-1 text-muted-foreground">
          {insights.map((text, i) => (
            <li key={i}>{text}</li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
};
