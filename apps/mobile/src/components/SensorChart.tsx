import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { historyStats, normalizeSeries, type SensorMetric, type SensorReading } from '@smart-home/core';
import { useT } from '../i18n';
import { useTheme } from '../theme';

const CHART_HEIGHT = 140;

const METRICS: Record<SensorMetric, { unit: string; digits: number; minSpan: number }> = {
  temperature: { unit: '°C', digits: 1, minSpan: 1 },
  humidity: { unit: '%', digits: 0, minSpan: 5 },
};

type Props = { readings: readonly SensorReading[] };

/**
 * Bar chart of recent sensor readings, built from plain Views so it needs no
 * chart library. Oldest reading on the left, newest (highlighted) on the right.
 */
export function SensorChart({ readings }: Props) {
  const { theme } = useTheme();
  const { t } = useT();
  const [metric, setMetric] = useState<SensorMetric>('temperature');
  const config = METRICS[metric];

  const stats = historyStats(readings, metric);
  const heights = normalizeSeries(
    readings.map((r) => r[metric]),
    config.minSpan,
  );
  const format = (v: number) => `${v.toFixed(config.digits)}${config.unit}`;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={[styles.segment, { backgroundColor: theme.bg }]} accessibilityRole="tablist">
        {(Object.keys(METRICS) as SensorMetric[]).map((key) => {
          const selected = key === metric;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setMetric(key)}
              style={[styles.segmentItem, selected && { backgroundColor: theme.surface }]}
            >
              <Text style={{ color: selected ? theme.text : theme.muted, fontWeight: selected ? '600' : '400' }}>
                {t.chart.metric[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!stats ? (
        <Text style={[styles.empty, { color: theme.muted }]}>{t.chart.waiting}</Text>
      ) : (
        <>
          <View
            style={styles.chart}
            accessible
            accessibilityLabel={t.chart.a11y(
              t.chart.metric[metric],
              readings.length,
              format(stats.min),
              format(stats.max),
              format(stats.latest),
            )}
          >
            {heights.map((h, i) => {
              const isLatest = i === heights.length - 1;
              return (
                <View
                  key={readings[i]!.at}
                  style={[
                    styles.bar,
                    {
                      height: Math.max(4, h * CHART_HEIGHT),
                      backgroundColor: theme.accent,
                      opacity: isLatest ? 1 : 0.35,
                    },
                  ]}
                />
              );
            })}
          </View>
          <View style={styles.axis}>
            <Text style={[styles.axisText, { color: theme.muted }]}>{t.chart.readingsAgo(readings.length)}</Text>
            <Text style={[styles.axisText, { color: theme.muted }]}>{t.chart.now}</Text>
          </View>

          <View style={styles.stats}>
            <Figure label={t.chart.min} value={format(stats.min)} />
            <Figure label={t.chart.average} value={format(stats.average)} />
            <Figure label={t.chart.max} value={format(stats.max)} />
            <Figure
              label={t.chart.change}
              value={`${stats.change >= 0 ? '+' : ''}${stats.change.toFixed(config.digits)}${config.unit}`}
            />
          </View>
        </>
      )}
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.figure}>
      <Text style={{ color: theme.muted, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: theme.text, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 },
  segment: { flexDirection: 'row', padding: 3, borderRadius: 10 },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 6, borderRadius: 8 },
  empty: { textAlign: 'center', paddingVertical: 48 },
  chart: { height: CHART_HEIGHT, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { flex: 1, borderRadius: 2 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: -6 },
  axisText: { fontSize: 11 },
  stats: { flexDirection: 'row', justifyContent: 'space-between' },
  figure: { gap: 2 },
});
