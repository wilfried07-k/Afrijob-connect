import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: '45847298670-fakktka7o2vpe16uejg0g5onhebmpkas.apps.googleusercontent.com',
});

export async function signInWithAccountPicker() {
  await GoogleSignin.signOut();
  return GoogleSignin.signIn();
}

export { GoogleSignin, statusCodes };
