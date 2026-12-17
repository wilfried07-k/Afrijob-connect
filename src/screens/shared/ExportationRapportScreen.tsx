import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  getAdminDashboardSummary,
  listCompanyJobs,
  listJobApplications,
  listOpenAdminJobs,
  type AdminDashboardSummary,
  type JobApplicationCandidate,
  type JobOffer,
} from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { colors } from '../../theme';

type Props = { navigation: { goBack: () => void } };
type SectionKey = 'overview' | 'candidates' | 'jobs';
type Section = { key: SectionKey; label: string; checked: boolean };
type ReportApplication = JobApplicationCandidate & { offer_title: string };
type ReportData = {
  companyName: string;
  jobs: JobOffer[];
  applications: ReportApplication[];
  adminSummary?: AdminDashboardSummary;
};

const SECTIONS: Section[] = [
  { key: 'overview', label: "Vue d'ensemble", checked: true },
  { key: 'candidates', label: 'Détail des candidatures', checked: true },
  { key: 'jobs', label: 'Performance des offres', checked: true },
];

const escapeCell = (value: string | number | undefined | null) =>
  `"${String(value ?? '').replace(/"/g, '""')}"`;

function buildRows(data: ReportData, sections: SectionKey[]): string[][] {
  const rows: string[][] = [];
  const isAdmin = Boolean(data.adminSummary);

  if (sections.includes('overview')) {
    rows.push(['Rapport EmploiCamer', new Date().toLocaleString('fr-FR')]);
    rows.push(['Organisation', data.companyName]);
    if (data.adminSummary) {
      rows.push(['Comptes utilisateurs', String(data.adminSummary.users)]);
      rows.push(['Entreprises', String(data.adminSummary.companies)]);
      rows.push(['Entreprises vérifiées', String(data.adminSummary.verified_companies)]);
      rows.push(['Offres ouvertes', String(data.adminSummary.open_jobs)]);
      rows.push(['Signalements en attente', String(data.adminSummary.pending_reports)]);
      rows.push(['Vérifications KYC en attente', String(data.adminSummary.pending_kyc)]);
      rows.push(['Comptes suspendus', String(data.adminSummary.active_bans)]);
    } else {
      rows.push(['Nombre d’offres', String(data.jobs.length)]);
      rows.push(['Offres ouvertes', String(data.jobs.filter((job) => job.status.toLowerCase() === 'ouvert').length)]);
      rows.push(['Candidatures reçues', String(data.applications.length)]);
      rows.push(['Candidats distincts', String(new Set(data.applications.map((application) => application.candidate_id)).size)]);
    }
    rows.push([]);
  }

  if (!isAdmin && sections.includes('candidates')) {
    rows.push(['Candidatures']);
    rows.push(['ID', 'Nom du candidat', 'Offre', 'Statut', 'Score de correspondance']);
    for (const application of data.applications) {
      rows.push([
        String(application.application_id),
        application.full_name || '',
        application.offer_title,
        application.status,
        application.match_score == null ? '' : String(application.match_score),
      ]);
    }
    rows.push([]);
  }

  if (sections.includes('jobs')) {
    rows.push(['Offres']);
    rows.push(['ID', 'Intitulé', 'Entreprise', 'Ville', 'Type de contrat', 'Statut', 'Créée le']);
    for (const job of data.jobs) {
      rows.push([
        String(job.id),
        job.title,
        job.company_name || data.companyName,
        job.city || '',
        job.contract_type || '',
        job.status,
        new Date(job.created_at).toLocaleDateString('fr-FR'),
      ]);
    }
  }
  return rows;
}

function buildHtml(rows: string[][], title: string): string {
  const tableRows = rows.map((row) => {
    const cells = row.map((cell) => `<td>${cell.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</td>`).join('');
    return `<tr>${cells}</tr>`;
  }).join('');
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:Arial,sans-serif;color:#202124;padding:24px}
    h1{font-size:22px;color:#174ea6}
    table{width:100%;border-collapse:collapse;font-size:11px}
    td{border:1px solid #d5d9e0;padding:7px;vertical-align:top}
    tr:nth-child(even){background:#f5f7fa}
  </style></head><body><h1>${safeTitle}</h1><table>${tableRows}</table></body></html>`;
}

export default function ExportationRapportScreen({ navigation }: Props) {
  const { authState } = useAuth();
  const accountType = authState.profile?.account_type;
  const isAdmin = accountType === 'admin';
  const availableSections = isAdmin
    ? SECTIONS.filter((section) => section.key !== 'candidates')
    : SECTIONS;
  const [sections, setSections] = useState<Section[]>(availableSections);
  const availableFormats = Platform.OS === 'web' ? ['CSV'] : ['PDF', 'CSV'];
  const [format, setFormat] = useState(availableFormats[0]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSections(isAdmin ? SECTIONS.filter((section) => section.key !== 'candidates') : SECTIONS);
  }, [isAdmin]);

  const toggle = (key: SectionKey) =>
    setSections((current) => current.map((section) =>
      section.key === key ? { ...section, checked: !section.checked } : section));

  const loadReportData = async (): Promise<ReportData> => {
    if (isAdmin) {
      const [adminSummary, jobs] = await Promise.all([
        getAdminDashboardSummary(),
        listOpenAdminJobs(),
      ]);
      return { companyName: 'Plateforme', jobs, applications: [], adminSummary };
    }

    const companyId = authState.profile?.company_id;
    if (accountType !== 'recruiter' || !companyId) {
      throw new Error('Un profil recruteur avec une entreprise configurée est nécessaire pour exporter ce rapport.');
    }
    const jobs = await listCompanyJobs(companyId);
    const applicationsByJob = await Promise.all(jobs.map((job) => listJobApplications(job.id)));
    const titleByJobId = new Map(jobs.map((job) => [job.id, job.title]));
    const applications = applicationsByJob.flatMap((items) => items.map((item) => ({
      ...item,
      offer_title: titleByJobId.get(item.job_offer_id) || '',
    })));
    return {
      companyName: authState.profile?.company_name || 'Entreprise',
      jobs,
      applications,
    };
  };

  const doExport = async () => {
    const selectedSections = sections.filter((section) => section.checked).map((section) => section.key);
    if (selectedSections.length === 0 || exporting) {
      if (selectedSections.length === 0) setError('Sélectionnez au moins une section.');
      return;
    }

    setExporting(true);
    setError('');
    try {
      const data = await loadReportData();
      const rows = buildRows(data, selectedSections);
      if (format === 'CSV') {
        const csv = `\uFEFF${rows.map((row) => row.map(escapeCell).join(',')).join('\r\n')}`;
        if (Platform.OS === 'web') {
          const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `rapport-emploi-${Date.now()}.csv`;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } else {
          const file = new File(Paths.cache, `rapport-emploi-${Date.now()}.csv`);
          file.create();
          file.write(csv);
          if (!(await Sharing.isAvailableAsync())) {
            throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
          }
          await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
        }
      } else {
        const { uri } = await Print.printToFileAsync({ html: buildHtml(rows, `Rapport — ${data.companyName}`) });
        if (!(await Sharing.isAvailableAsync())) {
          throw new Error('Le partage de fichiers n’est pas disponible sur cet appareil.');
        }
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: '.pdf' });
      }
    } catch (exportError) {
      setError((exportError as Error).message || 'Impossible de générer le rapport.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <View className="h-16 flex-row items-center gap-3 px-container-margin">
        <Pressable onPress={() => navigation.goBack()} hitSlop={8}>
          <MaterialIcons style={{ transform: [{ translateY: 4 }] }} name="arrow-back" size={24} color={colors.primary} />
        </Pressable>
        <Text className="font-sans-bold text-headline-md text-primary">Exporter un rapport</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, gap: 24, paddingBottom: 32 }}>
        <Text className="rounded-lg bg-surface-container-low p-md font-sans text-body-sm text-on-surface-variant">
          Le rapport est construit à partir des données enregistrées. Les données financières ne sont pas disponibles dans cette exportation.
        </Text>

        <View className="gap-md">
          <Text className="font-sans-semibold text-title-lg text-on-surface">Sections à inclure</Text>
          <View className="gap-2">
            {sections.map((section) => (
              <Pressable
                key={section.key}
                onPress={() => toggle(section.key)}
                className="flex-row items-center gap-md rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-md shadow-sm"
              >
                <View className={`h-6 w-6 items-center justify-center rounded border-2 ${section.checked ? 'border-primary bg-primary' : 'border-outline'}`}>
                  {section.checked && <MaterialIcons name="check" size={16} color="#ffffff" />}
                </View>
                <Text className="flex-1 font-sans-medium text-body-md text-on-surface">{section.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="gap-md">
          <Text className="font-sans-semibold text-title-lg text-on-surface">Format du fichier</Text>
          <View className="flex-row gap-2">
            {availableFormats.map((item) => {
              const active = item === format;
              return (
                <Pressable
                  key={item}
                  onPress={() => setFormat(item)}
                  className={`flex-1 items-center rounded-xl border-2 py-3 ${active ? 'border-primary bg-primary-container/10' : 'border-outline-variant bg-surface-container-lowest'}`}
                >
                  <Text className={`font-sans-semibold text-label-md ${active ? 'text-primary' : 'text-on-surface'}`}>{item}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {!!error && <Text accessibilityRole="alert" className="rounded-lg bg-error-container p-md font-sans text-body-sm text-on-error-container">{error}</Text>}

        <Pressable
          disabled={exporting}
          onPress={() => void doExport()}
          className="h-14 flex-row items-center justify-center gap-2 rounded-full bg-primary shadow-lg"
        >
          {exporting ? <ActivityIndicator color="#ffffff" /> : <MaterialIcons name="ios-share" size={20} color="#ffffff" />}
          <Text className="font-sans-semibold text-title-lg text-on-primary">
            {exporting ? 'Génération en cours...' : 'Générer et partager'}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
