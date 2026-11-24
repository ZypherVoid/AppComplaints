import LottieView from 'lottie-react-native';

/** Lottie ring burst behind the celebration badge (native). */
export function Burst({ size }: { size: number }) {
  return (
    <LottieView
      source={require('../../assets/lottie/burst.json')}
      autoPlay
      loop
      style={{ width: size, height: size, position: 'absolute' }}
    />
  );
}
