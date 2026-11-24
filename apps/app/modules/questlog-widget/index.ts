import { requireOptionalNativeModule } from 'expo';

interface QuestlogWidgetModule {
  /** Saves the widget snapshot JSON to SharedPreferences and refreshes all Glance widgets. */
  setSnapshot(json: string): Promise<void>;
  /** Returns task ids completed from the widget since the last call, and clears the queue. */
  takeCompletionQueue(): string[];
}

// Android only; null on iOS/web (iOS uses @bacons/apple-targets ExtensionStorage).
export default requireOptionalNativeModule<QuestlogWidgetModule>('QuestlogWidget');
