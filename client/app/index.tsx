import { View, Text, Button } from "react-native";
import { useClerk } from "@clerk/clerk-expo";

const index = () => {
  const { signOut } = useClerk();
  return (
    <View>
      <Text>Home</Text>
      <Button
        title="Logout"
        onPress={() => {
          signOut();
        }}
      />
    </View>
  );
};

export default index;
