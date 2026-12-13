import { BenutzerApiService } from '@/shared/api/benutzer-api.service';
import { svwsConnection, type SvwsConnectionService } from '@/shared/api/svws-connection.service';
import { err, ok, type Result } from '@/shared/utils/result';
import type { AngemeldeterBenutzer, PersonModus } from '@/shared/types/domain.types';
import { PhotoPermissionService } from './photo-permission.service';
import type { LoginCredentials, LoginResult } from '@/shared/types/login.types';

/** Feldbezogene Validierungsfehler des Anmeldeformulars. */
export type CredentialValidationError = 'baseUrl' | 'schema' | 'username';

/**
 * Meldet einen Benutzer am SVWS-Server an (HTTP Basic Auth) und ermittelt je
 * Personenkreis, ob er dort Fotos schreiben darf.
 *
 * Der SVWS-Server kennt keinen Login-Endpunkt: Die Anmeldung wird dadurch
 * verifiziert, dass ein geschützter Endpunkt erfolgreich antwortet.
 */
export class AuthService {
  constructor(
    private readonly client: SvwsConnectionService = svwsConnection,
    private readonly benutzerApi: BenutzerApiService = new BenutzerApiService(),
    private readonly permissions: PhotoPermissionService = new PhotoPermissionService()
  ) {}

  /**
   * Prüft die Eingaben des Anmeldedialogs rein syntaktisch.
   *
   * @param credentials - Rohwerte aus dem Formular
   * @returns die normalisierten Zugangsdaten oder die Liste fehlerhafter Felder
   */
  validate(credentials: LoginCredentials): Result<LoginCredentials, CredentialValidationError[]> {
    const errors: CredentialValidationError[] = [];
    const baseUrl = this.normalizeBaseUrl(credentials.baseUrl);

    if (baseUrl === null) {
      errors.push('baseUrl');
    }
    if (credentials.schema.trim() === '') {
      errors.push('schema');
    }
    if (credentials.username.trim() === '') {
      errors.push('username');
    }
    if (errors.length > 0) {
      return err(errors);
    }
    return ok({
      baseUrl: baseUrl ?? '',
      schema: credentials.schema.trim(),
      username: credentials.username.trim(),
      password: credentials.password,
      trustSelfSigned: credentials.trustSelfSigned,
    });
  }

  /**
   * Konfiguriert den HTTP-Client und verifiziert die Zugangsdaten.
   *
   * @param credentials - bereits per {@link AuthService.validate} normalisierte Daten
   * @returns Benutzerdaten und die Schreibberechtigung je Personenkreis
   * @throws {@link SvwsApiError} mit `status` 401 bei falschem Kennwort, `null` bei nicht
   *         erreichbarem Server (keine Antwort)
   */
  async login(credentials: LoginCredentials): Promise<LoginResult> {
    this.client.configure(credentials);
    try {
      const benutzer = await this.benutzerApi.getAngemeldetenBenutzer();
      return { benutzer, canEditFotos: await this.resolvePermissions(benutzer) };
    } catch (cause: unknown) {
      this.client.reset();
      throw cause;
    }
  }

  /** Verwirft die Verbindung; nachfolgende API-Aufrufe schlagen fehl. */
  logout(): void {
    this.client.reset();
  }

  /**
   * Normalisiert die Serveradresse: ergänzt fehlendes `https://` und entfernt
   * einen abschließenden Slash.
   *
   * @returns die normalisierte URL oder `null`, wenn sie unbrauchbar ist
   */
  normalizeBaseUrl(raw: string): string | null {
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (trimmed === '') {
      return null;
    }
    const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      return new URL(withScheme).origin + new URL(withScheme).pathname.replace(/\/$/, '');
    } catch {
      return null;
    }
  }

  /**
   * Beantwortet die Schreibfrage für **beide** Personenkreise.
   *
   * Der Katalog wird dafür nur einmal geholt: Er enthält ohnehin alle Gruppen,
   * und zwei Abrufe für dieselbe Antwort wären reine Wartezeit beim Anmelden.
   */
  private async resolvePermissions(
    benutzer: AngemeldeterBenutzer
  ): Promise<Readonly<Record<PersonModus, boolean>>> {
    if (benutzer.istAdmin) {
      return { schueler: true, lehrer: true };
    }
    const [kompetenzen, gruppen] = await Promise.all([
      this.benutzerApi.getKompetenzKatalog(),
      this.benutzerApi.getKompetenzGruppen(),
    ]);

    const canWrite = (modus: PersonModus): boolean =>
      this.permissions.canEditFotos(benutzer, this.permissions.findAendernId(modus, kompetenzen, gruppen));

    return { schueler: canWrite('schueler'), lehrer: canWrite('lehrer') };
  }
}
