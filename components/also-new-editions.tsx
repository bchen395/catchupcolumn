import { StyleSheet, View } from 'react-native';

import { LeadInAction } from '@/components/lead-in-action';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import type { EditionListItem } from '@/lib/editions';

type AlsoNewEditionsProps = {
  editions: EditionListItem[];
  onOpen: (editionId: string) => void;
};

// Under Home's hero, when several papers came in at once (UI_PASS §3): one
// quiet line per other Group's unread edition, "Also new: {Group} →". Each
// line goes once that edition is read. Renders nothing when there's none.
export const AlsoNewEditions = ({ editions, onOpen }: AlsoNewEditionsProps) => {
  if (editions.length === 0) return null;
  return (
    <View style={styles.list}>
      {editions.map((edition) => (
        <LeadInAction
          key={edition.id}
          leadIn={Strings.home.alsoNew}
          action={Strings.home.alsoNewAction(edition.group.name)}
          onPress={() => onOpen(edition.id)}
          align="start"
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  // Sits in the hero's own block, so it reads as part of the front page.
  list: {
    marginTop: -Layout.padding.md,
  },
});
