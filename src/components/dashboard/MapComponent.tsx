import React from 'react';
import { useStore } from '@/store/useStore';
import { Card } from '@/components/ui/card';
import { MapPin, Navigation } from 'lucide-react';

export const MapComponent: React.FC = () => {
  const { tramwayLines, selectedLineId } = useStore();
  const selectedLine = tramwayLines.find(line => line.id === selectedLineId);

  const getDensityColor = (level: number) => {
    if (level <= 2) return 'bg-green-500';
    if (level === 3) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getDensityText = (level: number) => {
    if (level <= 2) return 'Düşük';
    if (level === 3) return 'Orta';
    return 'Yüksek';
  };

  return (
    <div className="h-[500px] bg-gray-50 rounded-lg relative overflow-hidden">
      {/* Map placeholder with route visualization */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-100 via-green-50 to-blue-100">
        <div className="absolute inset-0 opacity-10">
          <svg width="100%" height="100%">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#000" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>
      </div>

      {selectedLine && (
        <div className="relative h-full p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Navigation className="h-5 w-5 text-primary" />
              <span className="font-medium">{selectedLine.name}</span>
            </div>
            <div 
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: selectedLine.color }}
            ></div>
          </div>

          {/* Route line */}
          <div className="absolute top-1/2 left-6 right-6 h-1 bg-gray-300 rounded transform -translate-y-1/2">
            <div 
              className="h-full rounded"
              style={{ backgroundColor: selectedLine.color }}
            ></div>
          </div>

          {/* Stations */}
          <div className="absolute top-1/2 left-6 right-6 transform -translate-y-1/2">
            <div className="flex justify-between items-center h-8">
              {selectedLine.stations.map((station) => (
                <div key={station.id} className="flex flex-col items-center">
                  <Card className="p-2 mb-2 shadow-md bg-white border-0">
                    <div className="flex items-center space-x-2 min-w-[120px]">
                      <div 
                        className={`w-3 h-3 rounded-full ${getDensityColor(station.densityLevel)}`}
                      ></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{station.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {getDensityText(station.densityLevel)}
                        </p>
                      </div>
                    </div>
                  </Card>
                  <div className="relative">
                    <MapPin 
                      className={`h-6 w-6 ${getDensityColor(station.densityLevel).replace('bg-', 'text-')}`}
                    />
                    <div 
                      className={`absolute -inset-2 rounded-full ${getDensityColor(station.densityLevel)} opacity-20 animate-pulse`}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Distance markers */}
          <div className="absolute bottom-4 left-6 right-6">
            <div className="flex justify-between text-xs text-muted-foreground">
              {selectedLine.stations.map((_, index) => (
                <span key={index}>{index * 2} km</span>
              ))}
            </div>
          </div>
        </div>
      )}

      {!selectedLine && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-muted-foreground">Bir tramvay hattı seçin</p>
          </div>
        </div>
      )}
    </div>
  );
};