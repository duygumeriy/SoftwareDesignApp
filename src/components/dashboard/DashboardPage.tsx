import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { MapComponent } from './MapComponent';
import { DensityReportModal } from './DensityReportModal';
import { StatCard } from '@/components/shared/StatCard';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { ChartContainer } from '@/components/shared/ChartContainer';
import { usePassengerAnalytics } from '@/hooks/usePassengerAnalytics';
import { usePassengerForecast } from '@/hooks/usePassengerForecast';
import { formatPassengerCount, formatHourLabel } from '@/utils/formatters';
import { motion } from 'framer-motion';
import { Users, MapPin, TrendingUp, Clock, Sparkles } from 'lucide-react';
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
} from 'recharts';

export const DashboardPage: React.FC = () => {
  const {
    tramwayLines,
    selectedLineId,
    setSelectedLineId,
    initializeData,
    passengerDateFilter,
    setPassengerDateFilter,
  } = useStore();
  const [showReportModal, setShowReportModal] = useState(false);

  const {
    loading: passengerLoading,
    error: passengerError,
    totalPassengers,
    busiestStation,
    busiestHour,
    stationCount,
    topStations,
    stationHourlySeries,
    availableMonths,
    refetch,
  } = usePassengerAnalytics({
    dateFilter: passengerDateFilter,
    selectedStationId: null,
    topN: 5,
  });

  useEffect(() => {
    initializeData();
  }, [initializeData]);

  const selectedLine = tramwayLines.find((line) => line.id === selectedLineId);

  const {
    loading: forecastLoading,
    error: forecastError,
    totalPredicted,
    forecastBusiestStation,
    targetDateBusiestHour: tomorrowBusiestHour,
    forecastHourlySeries,
    forecastDates,
    forecastDateRange,
    topForecastStations,
    refetch: refetchForecast,
  } = usePassengerForecast({
    selectedStationId: null,
    targetDate: null,
    topN: 5,
  });
  const hasForecastData = !forecastLoading && !forecastError && forecastDates.length > 0;

  const hasPassengerData = !passengerLoading && !passengerError && stationCount > 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <SectionHeader
        title="Genel Bakış"
        description="Kayseri raylı sistem yolcu yoğunluğu ve özet metrikler"
        actions={
          <div className="flex flex-col sm:flex-row gap-3">
            {hasPassengerData && availableMonths.length > 0 && (
              <Select
                value={passengerDateFilter?.month ?? 'all'}
                onValueChange={(v) => {
                  if (v === 'all') setPassengerDateFilter(undefined);
                  else setPassengerDateFilter({ month: v });
                }}
              >
                <SelectTrigger className="w-full sm:w-[200px]">
                  <SelectValue placeholder="Tümü" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tüm veri</SelectItem>
                  {availableMonths.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={selectedLineId || ''} onValueChange={setSelectedLineId}>
              <SelectTrigger className="w-full sm:w-[260px]">
                <SelectValue placeholder="Hat seçin" />
              </SelectTrigger>
              <SelectContent>
                {tramwayLines.map((line) => (
                  <SelectItem key={line.id} value={line.id}>
                    {line.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={() => setShowReportModal(true)}>
              Yoğunluk Bildir
            </Button>
          </div>
        }
      />

      {passengerError && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-4">
            <p className="text-sm text-destructive">{passengerError}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={refetch}>
              Tekrar dene
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <StatCard
            title="Toplam Yolcu"
            value={
              passengerLoading
                ? '…'
                : hasPassengerData
                  ? formatPassengerCount(totalPassengers)
                  : '—'
            }
            icon={TrendingUp}
            variant="primary"
            description={passengerDateFilter?.month ?? passengerDateFilter?.date ?? 'Tüm veri'}
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <StatCard
            title="En Yoğun Durak"
            value={
              passengerLoading
                ? '…'
                : busiestStation
                  ? busiestStation.stationName
                  : '—'
            }
            icon={MapPin}
            variant="success"
            description={
              busiestStation
                ? formatPassengerCount(busiestStation.totalPassengers) + ' yolcu'
                : undefined
            }
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <StatCard
            title="En Yoğun Saat"
            value={
              passengerLoading
                ? '…'
                : busiestHour != null
                  ? formatHourLabel(busiestHour.hour)
                  : '—'
            }
            icon={Clock}
            variant="warning"
            description={
              busiestHour != null
                ? formatPassengerCount(busiestHour.total) + ' yolcu'
                : undefined
            }
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <StatCard
            title="Durak Sayısı"
            value={passengerLoading ? '…' : stationCount}
            icon={Users}
            variant="muted"
          />
        </motion.div>
      </div>

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Harita Görünümü</CardTitle>
            <CardDescription>
              {selectedLine?.name || 'Bir tramvay hattı seçin'}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <MapComponent />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Yoğunluk Seviyeleri</CardTitle>
            <CardDescription>Renk kodları</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                <span className="text-sm">Düşük (1-2)</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                <span className="text-sm">Orta (3)</span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                <span className="text-sm">Yüksek (4-5)</span>
              </div>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">
                Seçili Hat: <span className="font-medium">{selectedLine?.name}</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Toplam İstasyon: <span className="font-medium">{selectedLine?.stations.length ?? 0}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {hasPassengerData && (
        <>
          <ChartContainer
            title="Saatlik Yolcu Dağılımı (Tüm Duraklar)"
            description="Saatlere göre toplam yolcu sayısı"
            isLoading={passengerLoading}
            isEmpty={stationHourlySeries.every((d) => d.passengerCount === 0)}
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={stationHourlySeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatPassengerCount(Number(value)),
                    'Yolcu',
                  ]}
                  labelFormatter={(label) => `Saat: ${label}`}
                />
                <Bar
                  dataKey="passengerCount"
                  fill="hsl(var(--chart-1))"
                  radius={[4, 4, 0, 0]}
                  name="Yolcu"
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>

          <ChartContainer
            title="En Yoğun Duraklar (Top 5)"
            description="Toplam yolcu sayısına göre"
            isLoading={passengerLoading}
            isEmpty={topStations.length === 0}
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={[...topStations].reverse()}
                layout="vertical"
                margin={{ left: 100 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => formatPassengerCount(v)} />
                <YAxis type="category" dataKey="stationName" width={90} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatPassengerCount(Number(value)),
                    'Toplam yolcu',
                  ]}
                />
                <Bar
                  dataKey="totalPassengers"
                  fill="hsl(var(--chart-2))"
                  radius={[0, 4, 4, 0]}
                  name="Toplam yolcu"
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </>
      )}

      {forecastError && (
        <Card className="border-amber-500/50 bg-amber-500/5">
          <CardContent className="py-4">
            <p className="text-sm text-amber-700 dark:text-amber-400">{forecastError}</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={refetchForecast}>
              Tekrar dene
            </Button>
          </CardContent>
        </Card>
      )}

      {hasForecastData && (
        <>
          <SectionHeader
            title="Tahmini Yoğunluk"
            description="ML tabanlı gelecek yolcu tahminleri — tahmin verisi geçmiş veriyle karıştırılmaz"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Yarın En Yoğun Saat"
              value={
                forecastLoading ? '…' : tomorrowBusiestHour != null
                  ? formatHourLabel(tomorrowBusiestHour.hour)
                  : '—'
              }
              icon={Clock}
              variant="warning"
              description={
                tomorrowBusiestHour != null
                  ? `${formatPassengerCount(tomorrowBusiestHour.total)} tahmini yolcu`
                  : 'Tahmin Verisi Bulunamadı'
              }
            />
            <StatCard
              title="Tahmini En Yoğun Durak"
              value={
                forecastLoading ? '…' : forecastBusiestStation?.stationName ?? '—'
              }
              icon={MapPin}
              variant="primary"
              description={
                forecastBusiestStation
                  ? `${formatPassengerCount(forecastBusiestStation.total)} tahmini yolcu`
                  : undefined
              }
            />
            <StatCard
              title="Gelecek 7 Gün Tahmini"
              value={forecastLoading ? '…' : formatPassengerCount(totalPredicted)}
              icon={Sparkles}
              variant="success"
              description={
                forecastDateRange
                  ? `${forecastDateRange.from} – ${forecastDateRange.to}`
                  : undefined
              }
            />
            <StatCard
              title="Tahmin Aralığı"
              value={
                forecastDateRange
                  ? `${forecastDateRange.from} / ${forecastDateRange.to}`
                  : '—'
              }
              icon={TrendingUp}
              variant="muted"
            />
          </div>

          <ChartContainer
            title="Tahmini Yolcu Yoğunluğu"
            description="Gelecek saatlere göre tahmini toplam yolcu (tahmin)"
            isLoading={forecastLoading}
            isEmpty={forecastHourlySeries.every((d) => d.passengerCount === 0)}
            emptyMessage="Tahmin Verisi Bulunamadı"
          >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={forecastHourlySeries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))} />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatPassengerCount(Number(value)),
                    'Tahmini yolcu',
                  ]}
                  labelFormatter={(label) => `Saat: ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="passengerCount"
                  stroke="hsl(var(--chart-3))"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ fill: 'hsl(var(--chart-3))' }}
                  name="Tahmin"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>

          <ChartContainer
            title="Tahmini En Yoğun Duraklar (Top 5)"
            description="Gelecek dönem tahminine göre"
            isLoading={forecastLoading}
            isEmpty={topForecastStations.length === 0}
            emptyMessage="Tahmin Verisi Bulunamadı"
          >
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={[...topForecastStations].reverse().map((s) => ({
                  ...s,
                  totalPassengers: s.total,
                }))}
                layout="vertical"
                margin={{ left: 100 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => formatPassengerCount(v)} />
                <YAxis type="category" dataKey="stationName" width={90} tick={{ fontSize: 12 }} />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatPassengerCount(Number(value)),
                    'Tahmini yolcu',
                  ]}
                />
                <Bar
                  dataKey="totalPassengers"
                  fill="hsl(var(--chart-3))"
                  radius={[0, 4, 4, 0]}
                  name="Tahmini yolcu"
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </>
      )}

      <DensityReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </motion.div>
  );
};
