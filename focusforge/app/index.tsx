import { Redirect } from 'expo-router';

// Immediately redirect from the bare root to the tabs group
export default function Index() {
  return <Redirect href="/(tabs)" />;
}
