import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/store/useStore';
import { StatCard } from '@/components/shared/StatCard';
import { SectionHeader } from '@/components/shared/SectionHeader';
import { motion } from 'framer-motion';
import { Download, Users, MessageSquare, TrendingUp, Calendar } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export const AdminPage: React.FC = () => {
  const { surveyResponses, densityReports, user } = useStore();
  const [selectedTab, setSelectedTab] = useState<'surveys' | 'reports'>('surveys');

  if (user?.role !== 'admin') {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Erişim Reddedildi</h2>
          <p className="text-muted-foreground">Bu sayfaya erişmek için admin yetkiniz olmalı.</p>
        </div>
      </div>
    );
  }

  const exportToCSV = (data: any[], filename: string) => {
    if (data.length === 0) {
      toast({
        title: "Uyarı",
        description: "Dışa aktarılacak veri bulunamadı",
        variant: "destructive",
      });
      return;
    }

    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(item => Object.values(item).join(',')).join('\n');
    const csv = headers + '\n' + rows;

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);

    toast({
      title: "Başarılı",
      description: `${filename} dosyası indirildi`,
    });
  };

  const activeUserCount = new Set([
    ...surveyResponses.map((s) => s.userId),
    ...densityReports.map((r) => r.userId),
  ]).size;
  const thisMonthSurveys = surveyResponses.filter(
    (s) => s.timestamp.getMonth() === new Date().getMonth()
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <SectionHeader
        title="Admin Panel"
        description="Sistem verileri ve kullanıcı geri bildirimlerini yönetin"
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <StatCard title="Toplam Anket" value={surveyResponses.length} icon={MessageSquare} variant="primary" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <StatCard title="Toplam Rapor" value={densityReports.length} icon={TrendingUp} variant="success" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <StatCard title="Aktif Kullanıcı" value={activeUserCount} icon={Users} variant="muted" />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <StatCard title="Bu Ay Anket" value={thisMonthSurveys} icon={Calendar} variant="muted" />
        </motion.div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex space-x-2">
            <Button
              variant={selectedTab === 'surveys' ? 'default' : 'outline'}
              onClick={() => setSelectedTab('surveys')}
            >
              Anket Sonuçları
            </Button>
            <Button
              variant={selectedTab === 'reports' ? 'default' : 'outline'}
              onClick={() => setSelectedTab('reports')}
            >
              Yoğunluk Raporları
            </Button>
          </div>
          <Button
            onClick={() => 
              selectedTab === 'surveys' 
                ? exportToCSV(surveyResponses, 'anket-sonuclari')
                : exportToCSV(densityReports, 'yogunluk-raporlari')
            }
            className="flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span>CSV İndir</span>
          </Button>
        </div>

        {selectedTab === 'surveys' && (
          <Card>
            <CardHeader>
              <CardTitle>Anket Sonuçları</CardTitle>
              <CardDescription>Kullanıcı memnuniyet anketleri</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Tarih</TableHead>
                      <TableHead>Memnuniyet</TableHead>
                      <TableHead>Sorunlar</TableHead>
                      <TableHead>Öneriler</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {surveyResponses.map((response) => (
                      <TableRow key={response.id}>
                        <TableCell className="font-mono text-sm">
                          {response.id.substring(0, 8)}...
                        </TableCell>
                        <TableCell>
                          {response.timestamp.toLocaleDateString('tr-TR')}
                        </TableCell>
                        <TableCell>
                          <Badge 
                            variant={response.satisfaction >= 4 ? 'default' : response.satisfaction >= 3 ? 'secondary' : 'destructive'}
                          >
                            {response.satisfaction}/5
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="flex flex-wrap gap-1">
                            {response.problems.slice(0, 3).map((problem, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {problem}
                              </Badge>
                            ))}
                            {response.problems.length > 3 && (
                              <Badge variant="outline" className="text-xs">
                                +{response.problems.length - 3}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={response.suggestions}>
                            {response.suggestions || 'Yok'}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {surveyResponses.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Henüz anket yanıtı bulunmuyor
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {selectedTab === 'reports' && (
          <Card>
            <CardHeader>
              <CardTitle>Yoğunluk Raporları</CardTitle>
              <CardDescription>Kullanıcı yoğunluk bildirimleri</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Tarih</TableHead>
                      <TableHead>İstasyon</TableHead>
                      <TableHead>Yoğunluk</TableHead>
                      <TableHead>Yorum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {densityReports.map((report) => (
                      <TableRow key={report.id}>
                        <TableCell className="font-mono text-sm">
                          {report.id.substring(0, 8)}...
                        </TableCell>
                        <TableCell>
                          {report.timestamp.toLocaleDateString('tr-TR')} {report.timestamp.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell>{report.stationId}</TableCell>
                        <TableCell>
                          <Badge 
                            variant={report.densityLevel <= 2 ? 'default' : report.densityLevel === 3 ? 'secondary' : 'destructive'}
                          >
                            {report.densityLevel}/5
                          </Badge>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={report.comment}>
                            {report.comment || 'Yok'}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {densityReports.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Henüz yoğunluk raporu bulunmuyor
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </motion.div>
  );
};