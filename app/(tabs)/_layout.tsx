import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { usePathname } from "expo-router";
import { GameProvider } from "../../src/context/GameContext";

export default function TabLayout() {
  const pathname = usePathname();
  const isBattleScreen = pathname === "/battle";

  return ( 
    <Tabs 
      screenOptions={{ 
        headerShown: false,
        tabBarStyle: isBattleScreen ? { display: 'none' } : undefined
      }}
    >
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: "Home", 
          tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} /> 
        }} 
      />
      
      <Tabs.Screen 
        name="decks" 
        options={{ 
          title: "Deck", 
          tabBarIcon: ({ color, size }) => <Ionicons name="albums" size={size} color={color} />
        }} 
      />
      
      <Tabs.Screen 
        name="vs" 
        options={{ 
          title: "Battle", 
          tabBarIcon: ({ color, size }) => <Ionicons name="flash" size={size} color={color} />
        }} 
      />
      
      <Tabs.Screen 
        name="pack" 
        options={{ 
          title: "Packs", 
          tabBarIcon: ({ color, size }) => <Ionicons name="cube" size={size} color={color} />
        }} 
      />
      
      <Tabs.Screen 
        name="profile" 
        options={{ 
          title: "Profile", 
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} /> 
        }} 
      />

      {/* Hidden screens - not shown in bottom navigation */}
      <Tabs.Screen 
        name="howto" 
        options={{ 
          href: null // Hide from tab bar
        }} 
      />
      
      <Tabs.Screen 
        name="battle" 
        options={{ 
          href: null // Hide from tab bar
        }} 
      />
      
      <Tabs.Screen 
        name="deckBuilder" 
        options={{ 
          href: null // Hide from tab bar
        }} 
      />
    </Tabs>

  );
}