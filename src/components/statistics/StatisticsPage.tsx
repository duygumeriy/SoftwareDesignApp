import React, { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useStore } from '@/store/useStore';
import { StatCard } from '@/components/shared/StatCard';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { ChartContainer } from '@/components/shared/ChartContainer';
import { usePassengerAnalytics } from '@/hooks/usePassengerAnalytics';
import { usePassengerForecast } from '@/hooks/usePassengerForecast';
import { formatPassengerCount, formatHourLabel } from '@/utils/formatters';
import { motion } from 'framer-motion';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import { MapPin, TrendingUp, Clock, Search, FilterX } from 'lucide-react';

export const StatisticsPage: React.FC = () => {
  const {
    selectedPassengerStationId,
    setSelectedPassengerStationId,
    passengerDateFilter,
    setPassengerDateFilter,
  } = useStore();

  const [stationSearch, setStationSearch] = useState('');

  const {
    loading: passengerLoading,
    error: passengerError,
    availableStations,
    topStations,
    stationHourlySeries,
    selectedStationSummary,
    availableMonths,
    refetch,
  } = usePassengerAnalytics({
    dateFilter: passengerDateFilter,
    selectedStationId: selectedPassengerStationId,
    topN: 10,
  });

  const filteredStations = useMemo(() => {
    if (!stationSearch.trim()) return availableStations;
    const q = stationSearch.trim().toLowerCase();
    return availableStations.filter(
      (s) =>
        s.stationName.toLowerCase().includes(q) ||
        s.stationId.toLowerCase().includes(q)
    );
  }, [availableStations, stationSearch]);

  const {
    loading: forecastLoading,
    error: forecastError,
    forecastDates,
    firstForecastDate,
    forecastHourlySeriesFirstDate,
    refetch: refetchForecast,
  } = usePassengerForecast({
    selectedStationId: selectedPassengerStationId,
    topN: 10,
  });

  const comparisonChartData = useMemo(() => {
    if (stationHourlySeries.length !== 24 || forecastHourlySeriesFirstDate.length !== 24) return [];
    return stationHourlySeries.map((h, i) => ({
      ...h,
      geçmiş: h.passengerCount,
      tahmin: forecastHourlySeriesFirstDate[i]?.passengerCount ?? 0,
    }));
  }, [stationHourlySeries, forecastHourlySeriesFirstDate]);

  const hasData = !passengerLoading && !passengerError && availableStations.length > 0;
  const hasFilter = passengerDateFilter != null || selectedPassengerStationId != null;

  const clearFilters = () => {
    setPassengerDateFilter(undefined);
    setSelectedPassengerStationId(null);
    setStationSearch('');
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <SectionHeader
        title="Durak Bazlı Analiz"
        description="Durak seçerek saatlik yolcu dağılımı ve en yoğun durakları inceleyin"
        actions={
          hasFilter ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              <FilterX className="h-4 w-4 mr-2" />
              Filtreleri Temizle
            </Button>
          ) : undefined
        }
      />

      {passengerError && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-4">
            <p className="text-sm text-destructive mb-2">{passengerError}</p>
            <Button variant="outline" size="sm" onClick={refetch}>
              Tekrar dene
            </Button>
          </CardContent>
        </Card>
      )}

      {hasData && (
        <>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 space-y-2">
              <label className="text-sm font-medium text-foreground">
                Durak Seçin
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Durak ara…"
                    value={stationSearch}
                    onChange={(e) => setStationSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={selectedPassengerStationId ?? '__all__'}
                  onValueChange={(v) => setSelectedPassengerStationId(v === '__all__' ? null : v)}
                >
                  <SelectTrigger className="w-full sm:min-w-[240px]">
                    <SelectValue placeholder="Durak seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Tüm duraklar</SelectItem>
                    {filteredStations.map((s) => (
                      <SelectItem key={s.stationId} value={s.stationId}>
                        {s.stationName}
                      </SelectItem>
                    ))}
                    {filteredStations.length === 0 && (
                      <SelectItem value="_none" disabled>
                        Veri Bulunamadı
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Ay / Tarih</label>
              <Select
                value={passengerDateFilter?.month ?? 'all'}
                onValueChange={(v) => {
                  if (v === 'all') setPassengerDateFilter(undefined);
                  else setPassengerDateFilter({ month: v });
                }}
              >
                <SelectTrigger className="w-full sm:w-[180px]">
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
            </div>
          </div>

          {selectedStationSummary && (
            <div>
              <h2 className="text-lg font-semibold mb-3">Seçili Durak Özeti</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Toplam Yolcu"
                  value={formatPassengerCount(selectedStationSummary.totalPassengers)}
                  icon={TrendingUp}
                  variant="primary"
                />
                <StatCard
                  title="Ortalama (saatlik)"
                  value={formatPassengerCount(selectedStationSummary.avgPassengersPerHour)}
                  icon={TrendingUp}
                  variant="muted"
                />
                <StatCard
                  title="En yoğun saat"
                  value={formatHourLabel(selectedStationSummary.peakHour)}
                  icon={Clock}
                  variant="warning"
                />
                <StatCard
                  title="En yoğun saatte yolcu"
                  value={formatPassengerCount(selectedStationSummary.peakHourCount)}
                  icon={MapPin}
                  variant="success"
                />
              </div>
            </div>
          )}

          <ChartContainer
            title="Saatlik Yolcu Dağılımı"
            description={
              selectedPassengerStationId
                ? 'Seçili durağa göre saatlik yolcu sayısı'
                : 'Tüm duraklar toplamı — saatlik yolcu sayısı'
            }
            isLoading={passengerLoading}
            isEmpty={stationHourlySeries.every((d) => d.passengerCount === 0)}
            emptyMessage="Veri Bulunamadı"
          >
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={stationHourlySeries}>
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
                <Line
                  type="monotone"
                  dataKey="passengerCount"
                  stroke="hsl(var(--chart-1))"
                  strokeWidth={2}
                  dot={{ fill: 'hsl(var(--chart-1))' }}
                  name="Yolcu"
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartContainer>

          <ChartContainer
            title="En Yoğun Duraklar"
            description="Toplam yolcu sayısına göre sıralama"
            isLoading={passengerLoading}
            isEmpty={topStations.length === 0}
            emptyMessage="Veri Bulunamadı"
          >
            <ResponsiveContainer width="100%" height={320}>
              <BarChart
                data={[...topStations].reverse()}
                layout="vertical"
                margin={{ left: 120 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tickFormatter={(v) => formatPassengerCount(v)} />
                <YAxis
                  type="category"
                  dataKey="stationName"
                  width={110}
                  tick={{ fontSize: 11 }}
                />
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

          {!forecastError && forecastDates.length > 0 && (
            <>
              <ChartContainer
                title="Gelecek Saat Tahmini"
                description={
                  selectedPassengerStationId
                    ? `Seçili durak — ${firstForecastDate ?? ''} tahmini saatlik yolcu`
                    : `Tüm duraklar — ${firstForecastDate ?? ''} tahmini saatlik toplam`
                }
                isLoading={forecastLoading}
                isEmpty={forecastHourlySeriesFirstDate.every((d) => d.passengerCount === 0)}
                emptyMessage="Tahmin Verisi Bulunamadı"
              >
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={forecastHourlySeriesFirstDate}>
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

              {comparisonChartData.length > 0 && (
                <ChartContainer
                  title="Geçmiş ve Tahmin Karşılaştırması"
                  description="Geçmiş veri (seçili filtre) ile ilk tahmin günü saatlik karşılaştırma"
                  isEmpty={false}
                >
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={comparisonChartData}>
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
                        dataKey="geçmiş"
                        stroke="hsl(var(--chart-1))"
                        strokeWidth={2}
                        dot={{ fill: 'hsl(var(--chart-1))' }}
                        name="Geçmiş veri"
                      />
                      <Line
                        type="monotone"
                        dataKey="tahmin"
                        stroke="hsl(var(--chart-3))"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={{ fill: 'hsl(var(--chart-3))' }}
                        name="Tahmini veri"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              )}
            </>
          )}
        </>
      )}

      {!passengerLoading && !passengerError && availableStations.length === 0 && (
        <ChartContainer
          title="Durak Bazlı Analiz"
          isEmpty
          emptyMessage="Veri Bulunamadı — yolcu verisi yüklenemedi veya boş."
        >
          <div />
        </ChartContainer>
      )}
    </motion.div>
  );
};
