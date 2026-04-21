import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, TramwayLine, DensityReport, SurveyResponse } from '@/types';
import type { DateFilter } from '@/utils/aggregation';

interface AppState {
  // Auth
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;

  // Tramway Data (map placeholder)
  tramwayLines: TramwayLine[];
  selectedLineId: string | null;
  setSelectedLineId: (lineId: string) => void;

  // Passenger analytics UI state (Kayseri data)
  selectedPassengerStationId: string | null;
  setSelectedPassengerStationId: (id: string | null) => void;
  passengerDateFilter: DateFilter | undefined;
  setPassengerDateFilter: (filter: DateFilter | undefined) => void;

  // Density Reports
  densityReports: DensityReport[];
  submitDensityReport: (stationId: string, densityLevel: number, comment?: string) => void;

  // Survey
  surveyResponses: SurveyResponse[];
  submitSurvey: (satisfaction: number, problems: string[], suggestions: string) => void;

  // Initialize data
  initializeData: () => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      isAuthenticated: false,

      login: async (email: string, _password: string) => {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        const user: User = {
          id: '1',
          email,
          name: email.split('@')[0],
          role: email.includes('admin') ? 'admin' : 'user',
        };
        set({ user, isAuthenticated: true });
      },

      register: async (email: string, _password: string, name: string) => {
        // Simulate API call
        await new Promise(resolve => setTimeout(resolve, 1000));
        const user: User = {
          id: Date.now().toString(),
          email,
          name,
          role: 'user',
        };
        set({ user, isAuthenticated: true });
      },

      logout: () => {
        set({ user: null, isAuthenticated: false });
      },

      // Tramway Data
      tramwayLines: [],
      selectedLineId: null,
      setSelectedLineId: (lineId: string) => set({ selectedLineId: lineId }),

      // Passenger analytics UI state
      selectedPassengerStationId: null,
      setSelectedPassengerStationId: (id) => set({ selectedPassengerStationId: id }),
      passengerDateFilter: undefined,
      setPassengerDateFilter: (filter) => set({ passengerDateFilter: filter }),

      // Density Reports
      densityReports: [],
      submitDensityReport: (stationId: string, densityLevel: number, comment?: string) => {
        const { user } = get();
        if (!user) return;

        const report: DensityReport = {
          id: Date.now().toString(),
          stationId,
          userId: user.id,
          densityLevel: densityLevel as any,
          timestamp: new Date(),
          comment,
        };

        set((state) => ({
          densityReports: [...state.densityReports, report],
        }));
      },

      // Survey
      surveyResponses: [],
      submitSurvey: (satisfaction: number, problems: string[], suggestions: string) => {
        const { user } = get();
        if (!user) return;

        const response: SurveyResponse = {
          id: Date.now().toString(),
          userId: user.id,
          satisfaction,
          problems,
          suggestions,
          timestamp: new Date(),
        };

        set((state) => ({
          surveyResponses: [...state.surveyResponses, response],
        }));
      },

      // Initialize data
      initializeData: () => {
        const mockLines: TramwayLine[] = [
          {
            id: '1',
            name: 'M1 - Yenikapi-Atatürk Havalimanı',
            color: '#dc2626',
            stations: [
              { id: '1-1', name: 'Yenikapi', lat: 41.0049, lng: 28.9503, densityLevel: 3, lineId: '1', lastUpdated: new Date() },
              { id: '1-2', name: 'Aksaray', lat: 41.0136, lng: 28.9496, densityLevel: 4, lineId: '1', lastUpdated: new Date() },
              { id: '1-3', name: 'Emniyet-Fatih', lat: 41.0186, lng: 28.9446, densityLevel: 2, lineId: '1', lastUpdated: new Date() },
              { id: '1-4', name: 'Topkapi-Ulubatli', lat: 41.0234, lng: 28.9365, densityLevel: 3, lineId: '1', lastUpdated: new Date() },
              { id: '1-5', name: 'Bayrampaşa-Maltepe', lat: 41.0364, lng: 28.8998, densityLevel: 1, lineId: '1', lastUpdated: new Date() },
            ]
          },
          {
            id: '2',
            name: 'M2 - Yenikapi-Haciosman',
            color: '#16a34a',
            stations: [
              { id: '2-1', name: 'Yenikapi', lat: 41.0049, lng: 28.9503, densityLevel: 4, lineId: '2', lastUpdated: new Date() },
              { id: '2-2', name: 'Şişhane', lat: 41.0254, lng: 28.9741, densityLevel: 5, lineId: '2', lastUpdated: new Date() },
              { id: '2-3', name: 'Taksim', lat: 41.0369, lng: 28.9850, densityLevel: 5, lineId: '2', lastUpdated: new Date() },
              { id: '2-4', name: 'Osmanbey', lat: 41.0484, lng: 28.9859, densityLevel: 3, lineId: '2', lastUpdated: new Date() },
              { id: '2-5', name: 'Şişli-Mecidiyeköy', lat: 41.0647, lng: 28.9859, densityLevel: 2, lineId: '2', lastUpdated: new Date() },
            ]
          },
          {
            id: '3',
            name: 'M3 - Kirazli-Olimpiyatkoy',
            color: '#3b82f6',
            stations: [
              { id: '3-1', name: 'Kirazli', lat: 41.0423, lng: 28.8234, densityLevel: 2, lineId: '3', lastUpdated: new Date() },
              { id: '3-2', name: 'Başakşehir', lat: 41.0654, lng: 28.8123, densityLevel: 3, lineId: '3', lastUpdated: new Date() },
              { id: '3-3', name: 'Siteler', lat: 41.0723, lng: 28.8045, densityLevel: 1, lineId: '3', lastUpdated: new Date() },
              { id: '3-4', name: 'İkitelli Sanayi', lat: 41.0845, lng: 28.7934, densityLevel: 4, lineId: '3', lastUpdated: new Date() },
              { id: '3-5', name: 'Olimpiyatkoy', lat: 41.0934, lng: 28.7823, densityLevel: 2, lineId: '3', lastUpdated: new Date() },
            ]
          }
        ];

        set({ tramwayLines: mockLines, selectedLineId: '1' });
      },
    }),
    {
      name: 'tramway-app-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        densityReports: state.densityReports,
        surveyResponses: state.surveyResponses,
      }),
    }
  )
);