// Nome do app num lugar só. A fonte é o "name" do app.json (o nome que aparece no celular).
import Constants from "expo-constants";

export const APP_NAME = Constants.expoConfig?.name ?? "Gear Tracker";
