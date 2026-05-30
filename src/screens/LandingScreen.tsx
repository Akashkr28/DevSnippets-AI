import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';

import { AppButton } from '@/components/AppButton';
import { radii, spacing } from '@/constants/theme';
import { useTheme } from '@/theme/ThemeProvider';

type Props = {
  onNext: () => void;
};

export function LandingScreen({ onNext }: Props) {
  const { colors } = useTheme();

  return (
    <ImageBackground
      source={require('../../assets/landing-workspace.jpg')}
      resizeMode="cover"
      style={styles.image}
      imageStyle={styles.imageStyle}
    >
      <LinearGradient
        colors={['rgba(3,8,7,0.18)', 'rgba(3,8,7,0.46)', 'rgba(3,8,7,0.86)']}
        locations={[0, 0.45, 1]}
        style={styles.overlay}
      >
        <View style={styles.top}>
          <View style={styles.mark}>
            <Ionicons name="code-slash" size={25} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.bottom}>
          <Text style={styles.name}>DevSnippets AI</Text>
          <AppButton icon="arrow-forward" label="Next" onPress={onNext} style={styles.nextButton} />
        </View>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  image: {
    flex: 1
  },
  imageStyle: {
    transform: [{ scale: 1.02 }]
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.xl
  },
  top: {
    alignItems: 'flex-start'
  },
  mark: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)'
  },
  name: {
    color: '#FFFFFF',
    fontSize: 46,
    lineHeight: 52,
    fontWeight: '900',
    letterSpacing: 0,
    textAlign: 'left'
  },
  bottom: {
    gap: spacing.xl
  },
  nextButton: {
    alignSelf: 'stretch'
  }
});
