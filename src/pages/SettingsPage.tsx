
import React from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { useSupabaseAuth } from "@/hooks/useSupabaseAuth";
import { readProfilePreferences, updateProfilePreferences } from "@/lib/profile-preferences";
import { useTranslation } from "react-i18next";
import { SettingsHeader } from "./components/SettingsHeader";
import { SettingsLanguageBlock } from "./components/SettingsLanguageBlock";
import { SettingsPreferenceBlock } from "./components/SettingsPreferenceBlock";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { user } = useSupabaseAuth();
  const [notifications, setNotifications] = React.useState<boolean>(true);
  const [location, setLocation] = React.useState<boolean>(false);
  const [loadingLocation, setLoadingLocation] = React.useState<boolean>(false);
  React.useEffect(() => {
    if (!user?.id) return;
    let current = true;
    readProfilePreferences(user.id).then((prefs) => {
      if (current && "location_enabled" in prefs) setLocation(Boolean(prefs.location_enabled));
    }).catch(() => {});
    return () => { current = false; };
  }, [user?.id]);

  const handleLocationToggle = async (checked: boolean) => {
    if (!user?.id) {
      setLocation(checked);
      return;
    }
    setLoadingLocation(true);

    // Atualiza local semântica/local state otimista
    setLocation(checked);

    try {
      await updateProfilePreferences(user.id, { location_enabled: checked });
    } catch {
      setLocation(!checked);
      toast({ title: t("settings.locationSaveFailed"), variant: "destructive" });
      return;
    } finally {
      setLoadingLocation(false);
    }

    // Exibe toast de acordo com a ação
    if (checked) {
      if (!navigator.geolocation) {
        toast({
          title: t("settings.locationUnavailable"),
          description: t("settings.yourDeviceDoesnTSupportLocation"),
          variant: "destructive",
        });
        setLocation(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        () => {
          toast({
            title: t("settings.locationSharingEnabled"),
            description: t("settings.goNomadCanSuggestPlacesNear"),
            variant: "default",
          });
        },
        () => {
          toast({
            title: t("settings.locationPermissionDenied"),
            description:
              t("settings.checkYourBrowserPermissionsToAllow"),
            variant: "destructive",
          });
        }
      );
    } else {
      toast({
        title: t("settings.locationSharingDisabled"),
        description: t("settings.youCanTurnItBackOn"),
        variant: "default",
      });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: t("settings_saved"),
      description: t("settings_saved_desc"),
    });
  };

  return (
    <main className="flex flex-col min-h-screen bg-background font-inter">
      {/* Cabeçalho */}
      <SettingsHeader />

      {/* Conteúdo Scrollable */}
      <form
        onSubmit={handleSave}
        className="flex-1 w-full max-w-xl mx-auto px-5 py-7 flex flex-col gap-6"
        style={{ minHeight: 0 }}
        id="form-settings"
      >
        {/* Seletor de idioma */}
        <SettingsLanguageBlock />

        <Separator className="my-1 bg-[#dadada]" />

        {/* Notificações */}
        <SettingsPreferenceBlock
          label={t("notifications_label")}
          description={t("notifications_desc")}
          checked={notifications}
          onCheckedChange={setNotifications}
          id="toggle-notifications"
        />

        <Separator className="my-1 bg-[#dadada]" />

        {/* Localização */}
        <SettingsPreferenceBlock
          label={t("location_label")}
          description={t("location_desc")}
          checked={location}
          onCheckedChange={handleLocationToggle}
          id="toggle-location"
          disabled={loadingLocation}
        />

        {/* Espaço extra para garantir visualização do botão fixo */}
        <div className="h-32" />
      </form>
      {/* Botão Fixo */}
      <div className="fixed left-0 right-0 bottom-0 bg-background/95 border-t border-[#E76F51]/10 px-6 py-5 flex justify-center z-50 shadow-soft">
        <Button
          type="submit"
          form="form-settings"
          className="w-full max-w-xl text-white bg-terra-600 hover:bg-terra-700 font-semibold py-3 rounded-lg shadow-xl"
          size="lg"
        >
          {t("save_changes")}
        </Button>
      </div>
    </main>
  );
}
