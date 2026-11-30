import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from './src/theme';
import { useCopy } from './src/hooks/useCopy';
import { useHistory } from './src/hooks/useHistory';
import { SubnetInfoScreen } from './src/screens/SubnetInfoScreen';
import { SubnettingScreen } from './src/screens/SubnettingScreen';
import { SupernettingScreen } from './src/screens/SupernettingScreen';
import { VLSMScreen } from './src/screens/VLSMScreen';
import { ConvertScreen } from './src/screens/ConvertScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';

const TABS = [
  { key: 'info', label: 'Subnet', title: 'IP Subnet Calculator' },
  { key: 'subnetting', label: 'Split', title: 'Subnetting' },
  { key: 'supernetting', label: 'Supernet', title: 'Supernetting' },
  { key: 'vlsm', label: 'VLSM', title: 'VLSM' },
  { key: 'convert', label: 'Convert', title: 'Binary · Hex · Decimal' },
  { key: 'history', label: 'Saved', title: 'Saved calculations' },
];

function Shell() {
  const t = useTheme();
  // Six tabs share the bar; on 320pt phones (iPhone SE) the default size clips.
  const tabFontSize = useWindowDimensions().width < 360 ? 11 : 12;
  const [tab, setTab] = useState('info');
  // Shared between tabs: the last network calculated on the Subnet tab becomes
  // the starting point for Split and VLSM, as on the desktop.
  const [network, setNetwork] = useState('192.168.1.0/24');
  const { copy, copied } = useCopy();
  const { history, save, remove, clear } = useHistory();

  const shared = { network, setNetwork, onSave: save, copy, copied };
  const current = TABS.find(x => x.key === tab);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.root, { backgroundColor: t.background }]}>
      <StatusBar style="auto" />
      <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>{current.title}</Text>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Screens stay mounted so their inputs survive switching tabs. */}
          <View style={tab !== 'info' && styles.hidden}><SubnetInfoScreen {...shared} /></View>
          <View style={tab !== 'subnetting' && styles.hidden}><SubnettingScreen {...shared} /></View>
          <View style={tab !== 'supernetting' && styles.hidden}><SupernettingScreen {...shared} /></View>
          <View style={tab !== 'vlsm' && styles.hidden}><VLSMScreen {...shared} /></View>
          <View style={tab !== 'convert' && styles.hidden}><ConvertScreen {...shared} /></View>
          {tab === 'history' && <HistoryScreen history={history} remove={remove} clear={clear} copy={copy} copied={copied} />}
        </ScrollView>
      </KeyboardAvoidingView>
      <SafeAreaView edges={['bottom']} style={[styles.tabBar, { backgroundColor: t.surface, borderColor: t.border }]}>
        {TABS.map(x => {
          const active = x.key === tab;
          return (
            <Pressable
              key={x.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={x.key === 'history' ? `${x.label}, ${history.length} saved` : x.label}
              onPress={() => setTab(x.key)}
              style={styles.tab}
            >
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[styles.tabText, { fontSize: tabFontSize, color: active ? t.primary : t.textMuted, fontWeight: active ? '700' : '500' }]}
              >
                {x.label}
              </Text>
              {/* The saved count is a badge so it never widens the label. */}
              {x.key === 'history' && history.length > 0 && (
                <View style={[styles.badge, { backgroundColor: t.primary }]}>
                  <Text style={[styles.badgeText, { color: t.primaryText }]}>{history.length}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </SafeAreaView>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Shell />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  content: { paddingHorizontal: 16, paddingBottom: 24 },
  hidden: { display: 'none' },
  tabBar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 2, minHeight: 48, justifyContent: 'center' },
  badge: { position: 'absolute', top: 4, right: 4, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 10, fontWeight: '700' },
});
