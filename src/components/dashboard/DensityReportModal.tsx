import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStore } from '@/store/useStore';
import { motion } from 'framer-motion';
import { toast } from '@/hooks/use-toast';

interface DensityReportModalProps {
  open: boolean;
  onClose: () => void;
}

export const DensityReportModal: React.FC<DensityReportModalProps> = ({ open, onClose }) => {
  const { tramwayLines, selectedLineId, submitDensityReport } = useStore();
  const [selectedStationId, setSelectedStationId] = useState('');
  const [densityLevel, setDensityLevel] = useState<number>(1);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedLine = tramwayLines.find(line => line.id === selectedLineId);

  const handleSubmit = async () => {
    if (!selectedStationId) {
      toast({
        title: "Hata",
        description: "Lütfen bir istasyon seçin",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      submitDensityReport(selectedStationId, densityLevel, comment);
      toast({
        title: "Başarılı",
        description: "Yoğunluk raporu gönderildi",
      });
      onClose();
      setSelectedStationId('');
      setDensityLevel(1);
      setComment('');
    } catch (error) {
      toast({
        title: "Hata",
        description: "Rapor gönderilirken bir hata oluştu",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const densityOptions = [
    { value: 1, label: "1 - Çok Düşük", description: "İstasyon neredeyse boş" },
    { value: 2, label: "2 - Düşük", description: "Az sayıda yolcu var" },
    { value: 3, label: "3 - Orta", description: "Normal yoğunluk" },
    { value: 4, label: "4 - Yüksek", description: "Oldukça kalabalık" },
    { value: 5, label: "5 - Çok Yüksek", description: "Aşırı kalabalık" },
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Yoğunluk Bildir</DialogTitle>
          <DialogDescription>
            Bulunduğunuz istasyondaki yolcu yoğunluğunu bildirin
          </DialogDescription>
        </DialogHeader>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 py-4"
        >
          <div className="space-y-2">
            <Label>İstasyon</Label>
            <Select value={selectedStationId} onValueChange={setSelectedStationId}>
              <SelectTrigger>
                <SelectValue placeholder="İstasyon seçin" />
              </SelectTrigger>
              <SelectContent>
                {selectedLine?.stations.map((station) => (
                  <SelectItem key={station.id} value={station.id}>
                    {station.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label>Yoğunluk Seviyesi</Label>
            <div className="grid grid-cols-1 gap-2">
              {densityOptions.map((option) => (
                <motion.button
                  key={option.value}
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`p-3 rounded-lg border text-left transition-colors ${
                    densityLevel === option.value
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-border hover:bg-muted'
                  }`}
                  onClick={() => setDensityLevel(option.value)}
                >
                  <div className="font-medium">{option.label}</div>
                  <div className="text-sm text-muted-foreground">{option.description}</div>
                </motion.button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="comment">Ek Yorum (Opsiyonel)</Label>
            <Textarea
              id="comment"
              placeholder="Durumla ilgili ek bilgiler..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="resize-none"
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={onClose}>
              İptal
            </Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? "Gönderiliyor..." : "Gönder"}
            </Button>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
};