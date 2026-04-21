import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/shared/StatCard';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { ChartContainer } from '@/components/shared/ChartContainer';
import { ReliabilityExplanation } from './ReliabilityExplanation';
import { EvaluationInsights } from './EvaluationInsights';
import { useModelEvaluation } from '@/hooks/useModelEvaluation';
import { formatPassengerCount, formatHourLabel } from '@/utils/formatters';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import {
  Activity,
  Target,
  Hash,
  TrendingUp,
  TrendingDown,
  Clock,
  Search,
} from 'lucide-react';

const RELIABILITY_COLOR: Record<string, string> = {
  'yüksek güven': 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400',
  'orta güven': 'bg-amber-500/20 text-amber-700 dark:text-amber-400',
  'düşük güven': 'bg-red-500/20 text-red-700 dark:text-red-400',
  'veri yok': 'bg-muted text-muted-foreground',
};

export const ForecastEvaluationPage: React.FC = () => {
  const [stationSearch, setStationSearch] = useState('');
  const [stationSort, setStationSort] = useState<'mae' | 'rmse' | 'bias' | 'best' | 'worst'>('mae');
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);

  const {
    data,
    loading,
    error,
    refetch,
    filteredStationMetrics,
    hourMetricsForChart,
    comparisonByHour,
    comparisonForStation,
  } = useModelEvaluation({
    stationSearch,
    stationSort,
    selectedStationId,
  });

  const summary = data?.summary;
  const peakMetrics = data?.peakHourMetrics;
  const bestStations = data?.bestStations ?? [];
  const worstStations = data?.worstStations ?? [];
  const topErrors = data?.topErrors ?? [];
  const comparisonData = selectedStationId && comparisonForStation.length > 0
    ? comparisonForStation.slice(0, 200).map((r) => ({
        label: formatHourLabel(r.hour),
        date: r.date,
        actual: r.actualPassengerCount,
        predicted: r.predictedPassengerCount,
      }))
    : comparisonByHour.map((r) => ({
        label: r.label,
        actual: r.actual,
        predicted: r.predicted,
      }));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <SectionHeader
        title="Tahmin Güvenilirliği"
        description="Model performans özeti, durak ve saat bazlı metrikler, gerçek–tahmin karşılaştırması"
        as="h1"
      />

      {error && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-4 flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={refetch}>
              Tekrar dene
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && !data && (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed bg-muted/30">
          <p className="text-sm text-muted-foreground">Model değerlendirme verisi yükleniyor…</p>
        </div>
      )}

      {!loading && !error && !data && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardContent className="py-6">
            <p className="text-sm text-amber-700 dark:text-amber-400">
              Veri bulunamadı. Model eğitimi ve değerlendirme çıktıları oluşturulduktan sonra bu sayfa dolar.
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Proje kökünden: <code className="bg-muted px-1 rounded">python -m ml.train_model</code>
            </p>
          </CardContent>
        </Card>
      )}

      {data && (
        <>
          {/* KPI cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              title="Genel MAE"
              value={summary ? summary.mae.toFixed(1) : '—'}
              icon={Activity}
              variant="primary"
              description="Ortalama mutlak hata"
            />
            <StatCard
              title="Genel RMSE"
              value={summary ? summary.rmse.toFixed(1) : '—'}
              icon={Target}
              variant="default"
              description="Kök ortalama kare hata"
            />
            <StatCard
              title="Doğrulama Örnek Sayısı"
              value={summary ? formatPassengerCount(summary.validationSize) : '—'}
              icon={Hash}
              variant="muted"
            />
            <StatCard
              title="En Güvenilir Durak"
              value={bestStations[0]?.stationName ?? '—'}
              icon={TrendingUp}
              variant="success"
              description={bestStations[0] ? `MAE: ${bestStations[0].mae.toFixed(1)}` : undefined}
            />
            <StatCard
              title="En Zayıf Tahmin Edilen Durak"
              value={worstStations[0]?.stationName ?? '—'}
              icon={TrendingDown}
              variant="warning"
              description={worstStations[0] ? `MAE: ${worstStations[0].mae.toFixed(1)}` : undefined}
            />
            <StatCard
              title="Yoğun Saat Performansı"
              value={
                peakMetrics?.peakHarderThanOffPeak === true
                  ? 'Zor'
                  : peakMetrics
                    ? 'Benzer'
                    : '—'
              }
              icon={Clock}
              variant={peakMetrics?.peakHarderThanOffPeak ? 'destructive' : 'muted'}
              description={peakMetrics ? `Peak MAE: ${peakMetrics.peak.mae.toFixed(1)}` : undefined}
            />
          </div>

          <EvaluationInsights data={data} />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <ChartContainer
                title="Saat Bazlı Hata Analizi"
                description="Saatlere göre ortalama MAE (0–23)"
                isLoading={loading}
                isEmpty={hourMetricsForChart.length === 0}
              >
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={hourMetricsForChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="hour" tickFormatter={(h) => `${h}`} />
                    <YAxis />
                    <Tooltip
                      labelFormatter={(h) => `Saat: ${formatHourLabel(Number(h))}`}
                      formatter={(value: unknown) => [Number(value).toFixed(1), 'MAE']}
                    />
                    <Bar dataKey="mae" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="MAE" />
                  </BarChart>
                </ResponsiveContainer>
              </ChartContainer>
            </div>
            <ReliabilityExplanation />
          </div>

          <ChartContainer
            title="Gerçek ve Tahmin Karşılaştırması"
            description={selectedStationId ? 'Seçili durak — saat bazlı ortalama' : 'Tüm doğrulama verisi — saat bazlı ortalama'}
            isLoading={loading}
            isEmpty={comparisonData.length === 0}
            emptyMessage="Karşılaştırma verisi yok"
          >
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                <Tooltip
                  formatter={(value: unknown) => [formatPassengerCount(Number(value)), '']}
                  labelFormatter={(label) => `Saat: ${label}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="actual"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  dot={false}
                  name="Gerçek Veri"
                />
                <Line
                  type="monotone"
                  dataKey="predicted"
                  stroke="hsl(var(--chart-3))"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                  name="Model Tahmini"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>

          {/* Station filter for comparison */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Karşılaştırma grafiği için durak:</span>
            <Select
              value={selectedStationId ?? 'all'}
              onValueChange={(v) => setSelectedStationId(v === 'all' ? null : v)}
            >
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Tümü" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tümü (saat ortalaması)</SelectItem>
                {data.stationMetrics.slice(0, 50).map((s) => (
                  <SelectItem key={s.stationId} value={s.stationId}>
                    {s.stationName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Station performance table */}
          <SectionHeader title="Durak Bazlı Performans" description="MAE, RMSE ve sapma (bias)" as="h2" />
          <div className="flex flex-wrap gap-2 mb-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Durak ara..."
                value={stationSearch}
                onChange={(e) => setStationSearch(e.target.value)}
                className="pl-8 w-[200px]"
              />
            </div>
            <Select value={stationSort} onValueChange={(v) => setStationSort(v as typeof stationSort)}>
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mae">MAE (artan)</SelectItem>
                <SelectItem value="rmse">RMSE (artan)</SelectItem>
                <SelectItem value="bias">Sapma (mutlak)</SelectItem>
                <SelectItem value="best">En iyiden en kötüye</SelectItem>
                <SelectItem value="worst">En kötüden en iyiye</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Durak</TableHead>
                      <TableHead className="text-right">Örnek</TableHead>
                      <TableHead className="text-right">MAE</TableHead>
                      <TableHead className="text-right">RMSE</TableHead>
                      <TableHead className="text-right">Sapma</TableHead>
                      <TableHead>Güven</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStationMetrics.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Veri bulunamadı
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredStationMetrics.slice(0, 100).map((row) => (
                        <TableRow key={row.stationId}>
                          <TableCell className="font-medium">
                            {row.stationName}
                            <span className="text-muted-foreground text-xs ml-1">({row.stationId})</span>
                          </TableCell>
                          <TableCell className="text-right tabular-nums">{row.sampleCount}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.mae.toFixed(1)}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.rmse.toFixed(1)}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.errorBias.toFixed(1)}</TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={RELIABILITY_COLOR[row.reliabilityLabel] ?? 'bg-muted'}
                            >
                              {row.reliabilityLabel}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Top errors */}
          <SectionHeader title="En Büyük Tahmin Hataları" description="Mutlak hataya göre ilk 20" as="h2" />
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Durak</TableHead>
                      <TableHead>Tarih</TableHead>
                      <TableHead>Saat</TableHead>
                      <TableHead className="text-right">Gerçek</TableHead>
                      <TableHead className="text-right">Tahmin</TableHead>
                      <TableHead className="text-right">Hata</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topErrors.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Veri bulunamadı
                        </TableCell>
                      </TableRow>
                    ) : (
                      topErrors.slice(0, 20).map((row, i) => (
                        <TableRow key={`${row.stationId}-${row.date}-${row.hour}-${i}`}>
                          <TableCell className="font-medium">{row.stationName}</TableCell>
                          <TableCell>{row.date}</TableCell>
                          <TableCell>{formatHourLabel(row.hour)}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.actual}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.predicted}</TableCell>
                          <TableCell className="text-right tabular-nums text-destructive">
                            {row.absoluteError}
                            {row.percentageError != null && (
                              <span className="text-muted-foreground text-xs ml-1">
                                (%{row.percentageError.toFixed(0)})
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </motion.div>
  );
};
