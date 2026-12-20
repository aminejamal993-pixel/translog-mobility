import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { COLORS, RADIUS, SHADOWS } from '@/theme/tokens';
import { BookingStop, DriverProfile, LatLng, ServiceType } from '@/types/models';
import { SERVICE_META } from '@/utils/calculations';

interface InteractiveMapProps {
  origin?: LatLng;
  destination?: LatLng;
  stops?: BookingStop[];
  driverCoord?: LatLng;
  nearbyDrivers?: DriverProfile[];
  service?: ServiceType;
  height?: number;
  etaMinutes?: number;
  distanceKm?: number;
  onDeviceLocation?: (coord: LatLng) => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  origin = { latitude: 33.5868, longitude: -7.6324 },
  destination,
  stops = [],
  driverCoord,
  nearbyDrivers = [],
  service = 'voiture',
  height = 220,
  etaMinutes,
  distanceKm,
  onDeviceLocation,
}) => {
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const width = 340;
  const padding = 34;

  const projectPoint = useMemo(() => {
    const allPoints: LatLng[] = [
      origin,
      ...(destination ? [destination] : []),
      ...stops.map((s) => s.coordinate),
      ...(driverCoord ? [driverCoord] : []),
      ...nearbyDrivers.map((d) => d.location),
    ];

    const lats = allPoints.map((p) => p.latitude);
    const lons = allPoints.map((p) => p.longitude);
    const minLat = Math.min(...lats) - 0.012;
    const maxLat = Math.max(...lats) + 0.012;
    const minLon = Math.min(...lons) - 0.015;
    const maxLon = Math.max(...lons) + 0.015;

    return (pt: LatLng) => {
      const x =
        padding +
        ((pt.longitude - minLon) / Math.max(0.001, maxLon - minLon)) * (width - padding * 2);
      const y =
        height -
        padding -
        ((pt.latitude - minLat) / Math.max(0.001, maxLat - minLat)) * (height - padding * 2);
      return { x, y };
    };
  }, [origin, destination, stops, driverCoord, nearbyDrivers, height]);

  const routePoints = useMemo(() => {
    if (!destination) return [];
    const pts = [origin, ...stops.map((s) => s.coordinate), destination].map(projectPoint);
    return pts;
  }, [origin, destination, stops, projectPoint]);

  const routePathD = useMemo(() => {
    if (routePoints.length < 2) return '';
    return routePoints
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [routePoints]);

  const originPt = projectPoint(origin);
  const destPt = destination ? projectPoint(destination) : null;
  const drvPt = driverCoord ? projectPoint(driverCoord) : null;
  const serviceColor = SERVICE_META[service].color;

  const handleUseMyLocation = async () => {
    setLocating(true);
    setGpsStatus(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setGpsStatus('Permission GPS refusée');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const coord = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
      onDeviceLocation?.(coord);
      setGpsStatus('Position GPS synchronisée');
    } catch {
      setGpsStatus('GPS indisponible');
    } finally {
      setLocating(false);
    }
  };

  return (
    <View style={[styles.container, { height }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        {/* Map base */}
        <Rect x="0" y="0" width={width} height={height} fill="#EEF2F7" />

        {/* Urban blocks / avenues grid */}
        {[40, 85, 130, 175].map((y) => (
          <Line key={`h_${y}`} x1="0" y1={y} x2={width} y2={y} stroke="#E2E8F0" strokeWidth="2" />
        ))}
        {[55, 120, 195, 270].map((x) => (
          <Line key={`v_${x}`} x1={x} y1="0" x2={x} y2={height} stroke="#E2E8F0" strokeWidth="2" />
        ))}
        <Path
          d={`M 0 ${height * 0.72} Q ${width * 0.45} ${height * 0.55}, ${width} ${height * 0.25}`}
          stroke="#CBD5E1"
          strokeWidth="6"
          fill="none"
        />

        {/* Route polyline */}
        {routePathD ? (
          <>
            <Path
              d={routePathD}
              stroke="#FFFFFF"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d={routePathD}
              stroke={serviceColor}
              strokeWidth="4"
              strokeDasharray="7,5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        ) : null}

        {/* Nearby drivers */}
        {nearbyDrivers.map((d) => {
          const p = projectPoint(d.location);
          return (
            <Circle
              key={d.id}
              cx={p.x}
              cy={p.y}
              r={6}
              fill={d.isOnline ? '#10B981' : '#94A3B8'}
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          );
        })}

        {/* Intermediate stops */}
        {stops.map((st) => {
          const p = projectPoint(st.coordinate);
          return (
            <Circle
              key={st.id}
              cx={p.x}
              cy={p.y}
              r={6}
              fill="#F59E0B"
              stroke="#FFFFFF"
              strokeWidth={2}
            />
          );
        })}

        {/* Origin marker */}
        <Circle cx={originPt.x} cy={originPt.y} r={11} fill={`${serviceColor}33`} />
        <Circle cx={originPt.x} cy={originPt.y} r={6} fill={serviceColor} stroke="#FFF" strokeWidth={2} />

        {/* Destination marker */}
        {destPt ? (
          <>
            <Circle cx={destPt.x} cy={destPt.y} r={11} fill="#EF444433" />
            <Circle cx={destPt.x} cy={destPt.y} r={6} fill="#EF4444" stroke="#FFF" strokeWidth={2} />
          </>
        ) : null}

        {/* Live driver marker */}
        {drvPt ? (
          <>
            <Circle cx={drvPt.x} cy={drvPt.y} r={14} fill="#0F172A22" />
            <Circle cx={drvPt.x} cy={drvPt.y} r={8} fill="#0F172A" stroke="#FFF" strokeWidth={2.5} />
          </>
        ) : null}
      </Svg>

      {/* Top-left route info pill */}
      {(distanceKm !== undefined || etaMinutes !== undefined) && (
        <View style={styles.infoPill}>
          <Ionicons name="navigate" size={14} color={serviceColor} />
          <Text style={styles.infoText}>
            {distanceKm !== undefined ? `${distanceKm} km` : ''}
            {distanceKm !== undefined && etaMinutes !== undefined ? ' • ' : ''}
            {etaMinutes !== undefined ? `ETA ${etaMinutes} min` : ''}
          </Text>
        </View>
      )}

      {onDeviceLocation && <Pressable style={styles.gpsBtn} onPress={handleUseMyLocation}>
        {locating ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : (
          <Ionicons name="locate" size={18} color={COLORS.navy} />
        )}
      </Pressable>}

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendText}>Schéma</Text>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: serviceColor }]} />
          <Text style={styles.legendText}>Départ</Text>
        </View>
        {destination && (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
            <Text style={styles.legendText}>Arrivée</Text>
          </View>
        )}
        {driverCoord && (
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#0F172A' }]} />
            <Text style={styles.legendText}>Chauffeur</Text>
          </View>
        )}
        {gpsStatus ? <Text style={styles.gpsNote}>{gpsStatus}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: '#EEF2F7',
    position: 'relative',
  },
  infoPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFFEE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    ...SHADOWS.sm,
  },
  infoText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  gpsBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFFEE',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  legend: {
    position: 'absolute',
    bottom: 8,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#FFFFFFDD',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.slate,
  },
  gpsNote: {
    marginLeft: 'auto',
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '600',
  },
});
