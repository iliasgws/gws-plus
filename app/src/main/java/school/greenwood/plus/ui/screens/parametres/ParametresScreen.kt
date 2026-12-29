package school.greenwood.plus.ui.screens.parametres

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.BorderStroke
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Logout
import school.greenwood.plus.ui.components.GlassSurface as Surface
import androidx.compose.material3.Icon
import school.greenwood.plus.ui.components.GlassIconButton as IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import school.greenwood.plus.ui.components.GlassSwitch as Switch
import school.greenwood.plus.ui.components.GlassButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.foundation.layout.Spacer
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import school.greenwood.plus.AppContainer
import school.greenwood.plus.data.ai.PresetsFournisseurs
import school.greenwood.plus.data.ai.TonIA
import school.greenwood.plus.data.repo.UpdatesRepository
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.data.session.URL_COMMUNAUTAIRE_DÉFAUT
import school.greenwood.plus.BuildConfig
import school.greenwood.plus.ui.MiseÀJourViewModel
import school.greenwood.plus.ui.ParametresViewModel
import school.greenwood.plus.ui.RéglagesIAViewModel
import school.greenwood.plus.ui.components.CarteMiseÀJour
import school.greenwood.plus.ui.components.DialogueDéconnexion
import school.greenwood.plus.ui.components.DialogueOublierCompte
import school.greenwood.plus.ui.components.ErrorInline
import school.greenwood.plus.ui.components.GwsCard
import school.greenwood.plus.ui.components.GlassPicker
import androidx.compose.foundation.selection.selectable
import school.greenwood.plus.ui.components.GwsLoadingIndicator
import school.greenwood.plus.ui.components.SectionLabel
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Les réglages de l'app, atteints depuis le Registre. Une seule section en
 * v1 : la durée d'absence à partir de laquelle le retour au premier plan
 * relance le chargement des données (data/session/Veille.kt). Le réglage
 * survit à la déconnexion (préférence d'app, comme le composeur).
 */

/** Une durée possible : minutes d'absence (0 = « jamais ») et son libellé. */
private data class OptionActualisation(val minutes: Int, val libellé: String)

private val OptionsActualisation = listOf(
    OptionActualisation(0, "Jamais"),
    OptionActualisation(1, "1 minute"),
    OptionActualisation(2, "2 minutes"),
    OptionActualisation(5, "5 minutes"),
    OptionActualisation(10, "10 minutes"),
)

/** Carte MCP distincte, teintée et légère, avec une bordure spéculaire. */
@Composable
private fun SectionMcp(urlPublique: String) {
    val contexte = LocalContext.current
    val pressePapiers = contexte.getSystemService(ClipboardManager::class.java)
    var adresseCopiée by remember { mutableStateOf(false) }
    val url = urlPublique.trimEnd('/')
    val accent = RegistreTheme.colors.accents["plus"] ?: RegistreTheme.accent
    val bordure = Brush.linearGradient(
        listOf(
            Color.White.copy(alpha = 0.78f),
            accent.teinte.copy(alpha = 0.44f),
            RegistreTheme.colors.sage.copy(alpha = 0.68f),
        ),
    )

    SectionLabel("Assistants IA et MCP")
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = PageShape,
        color = RegistreTheme.colors.page.copy(alpha = 0.88f),
        border = BorderStroke(1.dp, bordure),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Box(
                Modifier
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(
                        Brush.horizontalGradient(
                            listOf(Color.Transparent, Color.White.copy(alpha = 0.72f), Color.Transparent),
                        ),
                    ),
            )
            Text(
                text = "Connecter un assistant IA",
                style = MaterialTheme.typography.titleLarge,
                color = RegistreTheme.colors.ink,
            )
            Text(
                text = "Connecte ChatGPT ou Claude au serveur MCP de Greenwood School +. " +
                    "Le service est gratuit et chiffre les accès ; tu gardes le contrôle " +
                    "et peux révoquer les autorisations à tout moment.",
                style = MaterialTheme.typography.bodyMedium,
                color = RegistreTheme.colors.ink,
            )
            Text(
                text = "MCP est un protocole ouvert. La compatibilité dépend des capacités " +
                    "OAuth et MCP de chaque assistant.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
            GlassButton(
                onClick = {
                    contexte.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("$url/account")))
                },
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                shape = ControlShape,
            ) {
                Text("Gérer les accès MCP")
            }
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp)
                    .clip(ControlShape)
                    .clickable(role = Role.Button) {
                        pressePapiers?.setPrimaryClip(ClipData.newPlainText("Adresse MCP", "$url/mcp"))
                        adresseCopiée = true
                    }
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = if (adresseCopiée) "Adresse MCP copiée" else "Copier l'adresse MCP",
                    style = MaterialTheme.typography.bodyMedium,
                    color = accent.teinte,
                )
            }
            Text(
                text = "Greenwood School + est une application non officielle. " +
                    "ChatGPT, Claude et MCP appartiennent à leurs propriétaires respectifs " +
                    "et ne sont pas affiliés à Greenwood School +.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
        }
    }
}

/** Adresse du serveur scolaire : réglage d'appareil, changement avec purge. */
@Composable
private fun SectionServeurScolaire(
    adresse: String,
    adresseParDéfaut: String,
    enCours: Boolean,
    erreur: String?,
    surChanger: (String) -> Unit,
) {
    var saisie by remember(adresse) { mutableStateOf(adresse) }
    SectionLabel("Serveur de l'école")
    GwsCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Adresse actuelle",
                style = MaterialTheme.typography.bodyMedium,
                color = RegistreTheme.colors.ink,
            )
            Text(
                text = adresse,
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
            ChampRéglage(
                valeur = saisie,
                surChangement = { saisie = it },
                indicé = "https://school.example/botiapi/",
            )
            GlassButton(
                onClick = { surChanger(saisie) },
                enabled = !enCours && saisie.isNotBlank(),
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                shape = ControlShape,
            ) {
                Text(if (enCours) "Changement…" else "Enregistrer et changer de serveur")
            }
            if (adresse != adresseParDéfaut) {
                GlassButton(
                    onClick = { surChanger(adresseParDéfaut) },
                    enabled = !enCours,
                    modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
                    shape = ControlShape,
                ) {
                    Text("Revenir au serveur par défaut")
                }
            }
            erreur?.let { message ->
                ErrorInline(message = message)
            }
            Text(
                text = "Adresse complète de l'API scolaire, terminée par « /botiapi/ ». " +
                    "Changer de serveur efface la session de l'école, les données hors ligne, " +
                    "les médias en cache et l'instantané du registre : il faut se reconnecter. " +
                    "Les réglages de l'app et le compte communautaire sont conservés.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
        }
    }
}

@Composable
private fun RéglageBannière(titre: String, actif: Boolean, surChangement: (Boolean) -> Unit) {
    GwsCard(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth()
                .toggleable(value = actif, role = Role.Switch, onValueChange = surChangement)
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = titre,
                style = MaterialTheme.typography.bodyMedium,
                color = RegistreTheme.colors.ink,
                modifier = Modifier.weight(1f),
            )
            Switch(checked = actif, onCheckedChange = null)
        }
    }
}

@Composable
fun ParametresScreen(
    container: AppContainer,
    padding: PaddingValues,
    retour: () -> Unit,
) {
    val vm: ParametresViewModel = viewModel { ParametresViewModel(container) }
    val état by vm.état.collectAsStateWithLifecycle()
    // Mises à jour (issue #46) — l'état partagé vit dans UpdatesRepository ;
    // le VM du panneau ne porte que le canal bêta et les actions.
    val majVm: MiseÀJourViewModel = viewModel { MiseÀJourViewModel(container) }
    val vmIA: RéglagesIAViewModel = viewModel { RéglagesIAViewModel(container) }
    val majÉtat by container.misesÀJour.état.collectAsStateWithLifecycle()
    val canalBêta by majVm.canalBêta.collectAsStateWithLifecycle()
    val contexte = LocalContext.current
    var wordcraftActif by remember {
        mutableStateOf(school.greenwood.plus.documents.WordcraftSettings.enabled(contexte))
    }
    var notificationsAccordées by remember { mutableStateOf(container.misesÀJour.notificationsAccordées()) }
    // Déconnexion (issue #101) : second accès, pour la découvrabilité — le
    // chemin principal reste la pilule profil.
    var déconnexionDemandée by remember { mutableStateOf(false) }
    // Oubli du compte communautaire (issue #139) : confirmation obligatoire
    // avant toute destruction d'identité irréversible.
    var oubliCompteDemandé by remember { mutableStateOf(false) }
    val demandeurNotification = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { accordé -> notificationsAccordées = accordé }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RegistreTheme.colors.paper)
            .padding(padding),
    ) {
        // En-tête identique aux autres sous-écrans : retour, titre, surligneur.
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = retour) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Retour",
                    tint = RegistreTheme.colors.ink,
                )
            }
            Text(
                text = "Paramètres",
                style = MaterialTheme.typography.displayLarge,
                color = RegistreTheme.colors.ink,
            )
            // Le surligneur : le trait de l'onglet, sous le titre.
            Box(
                modifier = Modifier
                    .padding(top = 6.dp)
                    .size(width = 56.dp, height = 5.dp)
                    .clip(AnnotationShape)
                    .background(RegistreTheme.accent.conteneur),
            )
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp),
        ) {
            item(key = "experimental") {
            SectionLabel("Fonctionnalités expérimentales")
            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    Modifier.fillMaxWidth().toggleable(
                        value = wordcraftActif, role = Role.Switch,
                        onValueChange = {
                            wordcraftActif = it
                            school.greenwood.plus.documents.WordcraftSettings.setEnabled(contexte, it)
                        },
                    ).padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Column(Modifier.weight(1f)) {
                        Text("Lecteur WordCraft — bêta", style = MaterialTheme.typography.titleSmall)
                        Text(
                            "Ouvrir Word, ODT, RTF et les textes dans l’app, hors ligne. " +
                                "Expérimental : présentation variable, 10 Mo maximum, " +
                                "modifications non enregistrées. PDF, Excel et PowerPoint restent externes.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    Switch(checked = wordcraftActif, onCheckedChange = null)
                }
            }
            Spacer(Modifier.height(16.dp))
            }
            item(key = "type-compte") {
            SectionLabel("Type de compte")
            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(vertical = 4.dp)) {
                    ModeCompte.entries.forEach { mode ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(ControlShape)
                                .clickable { vm.choisirMode(mode) }
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(
                                    text = mode.libellé,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = RegistreTheme.colors.ink,
                                )
                                Text(
                                    text = mode.sousTitre,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = RegistreTheme.colors.chalk,
                                )
                            }
                            if (état.modeCompte == mode) {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "Choisi",
                                    tint = RegistreTheme.accent.teinte,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                    }
                }
            }
            Text(
                text = "Le mode élève garde sept onglets — Aperçu, Devoirs, Documents, Examens, " +
                    "Notes, Actualités, Événements — et masque les demandes administratives. Le " +
                    "mode parent garde la vue complète à six onglets. Ce réglage reste sur " +
                    "l'appareil et survit à la déconnexion.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 8.dp, start = 4.dp, end = 4.dp),
            )
            }
            item(key = "apparence-registre") {
            SectionLabel("Apparence")
            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .toggleable(
                            value = état.bannièreRegistreActivée,
                            role = Role.Switch,
                            onValueChange = vm::définirBannièreRegistre,
                        )
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = "Bannière de l'actualité du jour",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                        )
                        Text(
                            text = "Afficher l'illustration de l'école en haut de l'accueil.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    Switch(checked = état.bannièreRegistreActivée, onCheckedChange = null)
                }
            }
            }
            item(key = "apparence-cours") {
            GwsCard(modifier = Modifier.fillMaxWidth().padding(top = 8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth()
                        .toggleable(
                            value = état.bannièreCoursActivée,
                            role = Role.Switch,
                            onValueChange = vm::définirBannièreCours,
                        )
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = "Bannière des Cours",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                        )
                        Text(
                            text = "Afficher l'illustration en haut de l'emploi du temps.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    Switch(checked = état.bannièreCoursActivée, onCheckedChange = null)
                }
            }
            }
            item(key = "apparence-devoirs") {
            RéglageBannière("Bannière des Devoirs", état.bannièreDevoirsActivée, vm::définirBannièreDevoirs)
            }
            item(key = "apparence-documents") {
            RéglageBannière("Bannière des Documents", état.bannièreDocumentsActivée, vm::définirBannièreDocuments)
            }
            item(key = "apparence-actualites") {
            RéglageBannière("Bannière des Actualités", état.bannièreActualitésActivée, vm::définirBannièreActualités)
            }
            item(key = "actualisation") {
            SectionLabel("Actualisation des données")

            GlassPicker(
                title = "Actualiser au retour · " + (OptionsActualisation.firstOrNull { it.minutes == état.minutesRetour }?.libellé
                    ?: "${état.minutesRetour} minutes"),
                modifier = Modifier.fillMaxWidth(),
            ) { fermer ->
                Column(modifier = Modifier.padding(vertical = 4.dp)) {
                    OptionsActualisation.forEach { option ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(ControlShape)
                                .selectable(
                                    selected = état.minutesRetour == option.minutes,
                                    role = Role.RadioButton,
                                    onClick = { vm.choisirDurée(option.minutes); fermer() },
                                )
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = option.libellé,
                                style = MaterialTheme.typography.bodyMedium,
                                color = RegistreTheme.colors.ink,
                                modifier = Modifier.weight(1f),
                            )
                            if (état.minutesRetour == option.minutes) {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "Choisi",
                                    tint = RegistreTheme.accent.teinte,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                    }
                }
            }

            Text(
                text = "Quand l'application reste en arrière-plan pendant au moins la durée choisie, " +
                    "sa réouverture relance le chargement des données — ce qui est déjà affiché " +
                    "reste visible pendant l'actualisation.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 10.dp, start = 4.dp, end = 4.dp),
            )
            }
            item(key = "chauffage-arriere-plan") {
            RéglageBannière(
                "Actualiser toutes les sections en arrière-plan",
                état.chauffageToutActivé,
                vm::définirChauffageTout,
            )
            Text(
                text = "Dès que l'application s'ouvre ou qu'un écran est actualisé, les autres " +
                    "sections (Cours, Devoirs, Documents, Messages, Demandes, Actualités) se " +
                    "rafraîchissent aussi, et leurs images et pièces jointes entrent dans le " +
                    "cache. Chaque onglet s'ouvre alors déjà rempli. Désactivé, seul l'écran " +
                    "que tu consultes se rafraîchit.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 6.dp, start = 4.dp, end = 4.dp),
            )
            }
            if (BuildConfig.GWS_MCP_PUBLIC_URL.isNotBlank()) {
                item(key = "mcp") {
                SectionMcp(urlPublique = BuildConfig.GWS_MCP_PUBLIC_URL)
                }
            }
            item(key = "ia") {
            SectionLabel("Assistant IA")

            SectionIA(vmIA = vmIA)
            }
            item(key = "communaute-intro") {
            SectionLabel("Serveur communautaire")

            Text(
                text = "La section Communauté et la classification IA de l'espace élève " +
                    "utilisent un serveur fixe, verrouillé dans l'application. Les listes " +
                    "publiques y sont ouvertes à tous, les écritures passent par un compte " +
                    "anonyme créé sur cet appareil. Ce compte communautaire est INDÉPENDANT " +
                    "du compte de l'école : il lui survit, y compris si un autre compte " +
                    "scolaire se connecte ensuite sur cet appareil — il appartient à " +
                    "l'appareil, jamais à une famille en particulier.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 2.dp, start = 4.dp, end = 4.dp, bottom = 6.dp),
            )
            }
            item(key = "communaute-carte") {
            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Text(
                        text = "Serveur fixe : $URL_COMMUNAUTAIRE_DÉFAUT",
                        style = MaterialTheme.typography.bodyMedium,
                        color = RegistreTheme.colors.ink,
                    )
                    Text(
                        text = "Les devoirs et événements sont classés côté serveur (Jev et repli " +
                            "serveur) : aucune clé ni logique de classement ne réside dans l'app.",
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                        modifier = Modifier.padding(top = 4.dp),
                    )
                    // Test silencieux : GET /health, sans compte ni jeton.
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(ControlShape)
                            .clickable(enabled = !état.testEnCours) { vm.testerServeurCommunautaire() }
                            .padding(vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = if (état.testEnCours) "Test de connexion…" else "Tester la connexion",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                            modifier = Modifier.weight(1f),
                        )
                        if (état.testEnCours) {
                            GwsLoadingIndicator(
                                modifier = Modifier.size(18.dp),
                                color = RegistreTheme.colors.chalk,
                            )
                        } else {
                            when (état.testRéussi) {
                                true -> Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "Serveur joignable",
                                    tint = RegistreTheme.accent.teinte,
                                    modifier = Modifier.size(18.dp),
                                )
                                false -> Icon(
                                    imageVector = Icons.Rounded.ErrorOutline,
                                    contentDescription = "Serveur injoignable",
                                    tint = RegistreTheme.colors.redPen,
                                    modifier = Modifier.size(18.dp),
                                )
                                null -> Unit
                            }
                        }
                    }
                    // Oubli du compte (issue #139) : JAMAIS silencieux — un
                    // dialogue avertit de l'irréversibilité avant tout ; DELETE
                    // /compte + oubli local, jamais bloqué par le réseau.
                    if (état.compteCommunautaire) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(ControlShape)
                                .clickable(enabled = !état.révocationEnCours) { oubliCompteDemandé = true }
                                .padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text(
                                text = if (état.révocationEnCours) "Suppression…" else "Oublier le compte communautaire",
                                style = MaterialTheme.typography.bodyMedium,
                                color = RegistreTheme.colors.redPen,
                                modifier = Modifier.weight(1f),
                            )
                            if (état.révocationEnCours) {
                                GwsLoadingIndicator(
                                    modifier = Modifier.size(18.dp),
                                    color = RegistreTheme.colors.chalk,
                                )
                            }
                        }
                    }
                }
            }
            }
            item(key = "communaute-statut") {
            when (état.testRéussi) {
                true -> Text(
                    text = "Serveur joignable.",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(top = 8.dp, start = 4.dp, end = 4.dp),
                )
                false -> ErrorInline(
                    message = "Serveur injoignable — vérifie ta connexion.",
                    modifier = Modifier.padding(top = 8.dp, start = 4.dp, end = 4.dp),
                )
                null -> Unit
            }

            Text(
                text = "Le jeton du compte communautaire est conservé chiffré dans les " +
                    "réglages de l'app et ne sert qu'à ce serveur ; aucune donnée " +
                    "personnelle n'y est envoyée (seul un identifiant pseudonyme " +
                    "accompagne tes contenus). Il n'est jamais supprimé par la " +
                    "déconnexion de l'école — seule l'action « Oublier le compte " +
                    "communautaire » ci-dessus le détruit, après confirmation.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 10.dp, start = 4.dp, end = 4.dp),
            )
            }
            item(key = "mises-a-jour") {
            SectionLabel("Mises à jour")

            // La même carte que le Registre quand une publication plus
            // récente attend (issue #46).
            if (majÉtat.disponible != null) {
                CarteMiseÀJour(
                    état = majÉtat,
                    peutInstaller = container.misesÀJour.peutInstaller(),
                    surMettreÀJour = majVm::mettreÀJour,
                    surInstaller = majVm::relancerInstallation,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }
            }
            item(key = "mises-a-jour-carte") {
            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(vertical = 4.dp)) {
                    // Version installée, avec le lien vers la page GitHub —
                    // un rappel discret de l'origine de l'app (issue #46).
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "Version installée",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                            modifier = Modifier.weight(1f),
                        )
                        val uris = androidx.compose.ui.platform.LocalUriHandler.current
                        Text(
                            text = BuildConfig.VERSION_NAME,
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                            modifier = Modifier.clickable {
                                uris.openUri(UpdatesRepository.PAGE_RELEASES)
                            },
                        )
                    }
                    // Contrôle manuel.
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(ControlShape)
                            .clickable(enabled = !majÉtat.contrôle) { majVm.vérifier() }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = if (majÉtat.contrôle) "Vérification…" else "Vérifier les mises à jour",
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                            modifier = Modifier.weight(1f),
                        )
                        if (majÉtat.contrôle) {
                            GwsLoadingIndicator(
                                modifier = Modifier.size(18.dp),
                                color = RegistreTheme.colors.chalk,
                            )
                        }
                    }
                    // Canal bêta — stable par défaut, opt-in (issue #46).
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(ControlShape)
                            .clickable { majVm.définirCanalBêta(!canalBêta) }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Column(Modifier.weight(1f)) {
                            Text(
                                text = "Participer aux bêtas",
                                style = MaterialTheme.typography.bodyMedium,
                                color = RegistreTheme.colors.ink,
                            )
                            Text(
                                text = "Proposer aussi les préversions, avant leur publication stable.",
                                style = MaterialTheme.typography.bodySmall,
                                color = RegistreTheme.colors.chalk,
                            )
                        }
                        if (canalBêta) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = "Actif",
                                tint = RegistreTheme.accent.teinte,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }
                    // Permission notifications — utile seulement sous Android 13+.
                    if (android.os.Build.VERSION.SDK_INT >= 33) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(ControlShape)
                                .clickable(enabled = !notificationsAccordées) {
                                    demandeurNotification.launch(
                                        android.Manifest.permission.POST_NOTIFICATIONS,
                                    )
                                }
                                .padding(horizontal = 14.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(
                                    text = "Alertes de mise à jour",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = RegistreTheme.colors.ink,
                                )
                                Text(
                                    text = if (notificationsAccordées) "Accordées" else "Autoriser la notification quand une version sort",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = RegistreTheme.colors.chalk,
                                )
                            }
                            if (notificationsAccordées) {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = "Accordées",
                                    tint = RegistreTheme.accent.teinte,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                    }
                }
            }
            }
            item(key = "mises-a-jour-notes") {
            majÉtat.erreur?.let { message ->
                ErrorInline(
                    message = message,
                    modifier = Modifier.padding(top = 8.dp, start = 4.dp, end = 4.dp),
                )
            }

            Text(
                text = "L'application vérifie les nouvelles versions sur la page GitHub du projet " +
                    "(au plus une fois par 12 h, à l'ouverture) — aucun serveur intermédiaire, " +
                    "aucune donnée personnelle. Le téléchargement passe par le lien direct de la " +
                    "publication, puis l'installateur du système prend le relais.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 10.dp, start = 4.dp, end = 4.dp),
            )
            }
            item(key = "serveur-scolaire") {
            SectionServeurScolaire(
                adresse = état.serveurScolaire,
                adresseParDéfaut = état.serveurParDéfaut,
                enCours = état.changementServeurEnCours,
                erreur = état.erreurServeurScolaire,
                surChanger = vm::changerServeurScolaire,
            )
            }
            item(key = "compte") {
            SectionLabel("Compte")

            GwsCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp)
                        .clip(ControlShape)
                        .clickable(enabled = !état.déconnexionEnCours) { déconnexionDemandée = true }
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Logout,
                        contentDescription = null,
                        tint = if (état.déconnexionEnCours) {
                            RegistreTheme.colors.chalk
                        } else {
                            RegistreTheme.colors.ink
                        },
                        modifier = Modifier.size(20.dp),
                    )
                    Text(
                        text = if (état.déconnexionEnCours) "Déconnexion…" else "Se déconnecter",
                        style = MaterialTheme.typography.bodyMedium,
                        color = if (état.déconnexionEnCours) {
                            RegistreTheme.colors.chalk
                        } else {
                            RegistreTheme.colors.ink
                        },
                        modifier = Modifier.weight(1f),
                    )
                }
            }

            Text(
                text = "La déconnexion purge la session de l'école et les dernières données " +
                    "affichées ; les réglages de l'app (actualisation, IA, canal bêta) sont " +
                    "conservés. Le compte communautaire est INDÉPENDANT du compte de " +
                    "l'école : il reste sur cet appareil et n'est jamais présenté comme " +
                    "appartenant au compte scolaire qui s'y connecte — pour le supprimer, " +
                    "utilise « Oublier le compte communautaire » plus haut.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 10.dp, start = 4.dp, end = 4.dp),
            )
            }
        }
            if (oubliCompteDemandé) {
                DialogueOublierCompte(
                    enCours = état.révocationEnCours,
                    onConfirmer = {
                        oubliCompteDemandé = false
                        vm.révoquerCompteCommunautaire()
                    },
                    onAnnuler = { oubliCompteDemandé = false },
                )
            }

            if (déconnexionDemandée) {
                DialogueDéconnexion(
                    enCours = état.déconnexionEnCours,
                    onConfirmer = { vm.déconnexion() },
                    onAnnuler = { déconnexionDemandée = false },
                )
            }
    }
}

/*
 * L'assistant IA du composeur (issue #56) : activation, ton par défaut,
 * fournisseur OpenAI-compatible (presets ou URL libre), modèle et clé BYOK.
 * La clé reste dans les préférences de l'app — elle n'est jamais loguée ni
 * envoyée ailleurs qu'au fournisseur choisi.
 */

/** Un champ de saisie discret, dans le style du composeur. */
@Composable
private fun ChampRéglage(
    valeur: String,
    surChangement: (String) -> Unit,
    indicé: String,
    masqué: Boolean = false,
) {
    Surface(
        shape = ControlShape,
        color = RegistreTheme.colors.page,
        border = androidx.compose.foundation.BorderStroke(1.dp, RegistreTheme.colors.sage),
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 4.dp),
    ) {
        androidx.compose.foundation.text.BasicTextField(
            value = valeur,
            onValueChange = surChangement,
            modifier = Modifier
                .padding(horizontal = 12.dp, vertical = 10.dp),
            textStyle = TextStyle(
                color = RegistreTheme.colors.ink,
                fontSize = MaterialTheme.typography.bodyMedium.fontSize,
            ),
            visualTransformation = if (masqué) {
                androidx.compose.ui.text.input.PasswordVisualTransformation()
            } else {
                androidx.compose.ui.text.input.VisualTransformation.None
            },
            cursorBrush = androidx.compose.ui.graphics.SolidColor(RegistreTheme.colors.ink),
            decorationBox = { champInterne ->
                if (valeur.isEmpty()) {
                    Text(
                        text = indicé,
                        style = MaterialTheme.typography.bodyMedium,
                        color = RegistreTheme.colors.chalk,
                        maxLines = 1,
                    )
                }
                champInterne()
            },
            singleLine = true,
        )
    }
}

/** Une puce de choix (ton, fournisseur) : pleine quand choisie. */
@Composable
private fun PuceChoix(
    libellé: String,
    choisi: Boolean,
    onChoisir: () -> Unit,
) {
    Surface(
        shape = AnnotationShape,
        color = if (choisi) RegistreTheme.colors.ink else RegistreTheme.colors.sage,
        modifier = Modifier
            .clip(AnnotationShape)
            .clickable(onClick = onChoisir),
    ) {
        Text(
            text = libellé,
            style = MaterialTheme.typography.labelMedium,
            color = if (choisi) RegistreTheme.colors.page else RegistreTheme.colors.ink,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
        )
    }
}

@OptIn(androidx.compose.foundation.layout.ExperimentalLayoutApi::class)
@Composable
private fun SectionIA(vmIA: RéglagesIAViewModel) {
    val réglages by vmIA.réglages.collectAsStateWithLifecycle()

    Text(
        text = "L'IA aide à relire et reformuler les messages du composeur. " +
            "Elle fonctionne avec ton propre compte chez un fournisseur " +
            "(clé API) — rien ne transite par l'école ni par l'app. " +
            "Seul le texte que tu choisis de transformer est envoyé.",
        style = MaterialTheme.typography.bodySmall,
        color = RegistreTheme.colors.chalk,
        modifier = Modifier.padding(top = 2.dp, start = 4.dp, end = 4.dp, bottom = 6.dp),
    )

    GwsCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(14.dp)) {
            // Activation.
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(ControlShape)
                    .clickable { vmIA.définir(réglages.copy(actif = !réglages.actif)) }
                    .padding(vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Column(Modifier.weight(1f)) {
                    Text(
                        text = "IA dans le composeur",
                        style = MaterialTheme.typography.bodyMedium,
                        color = RegistreTheme.colors.ink,
                    )
                    Text(
                        text = "Bouton ✨ à côté du micro, actions Relire, Réécrire et plus.",
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                if (réglages.actif) {
                    Icon(
                        imageVector = Icons.Rounded.CheckCircle,
                        contentDescription = "Actif",
                        tint = RegistreTheme.accent.teinte,
                        modifier = Modifier.size(18.dp),
                    )
                }
                // Une vraie case à cocher, toujours visible — l'état ne doit
                // jamais se deviner à l'absence d'une icône.
                androidx.compose.material3.Checkbox(
                    checked = réglages.actif,
                    onCheckedChange = { vmIA.définir(réglages.copy(actif = it)) },
                )
            }

            // Ton par défaut.
            Text(
                text = "Ton par défaut",
                style = MaterialTheme.typography.labelMedium,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 12.dp, bottom = 6.dp),
            )
            androidx.compose.foundation.layout.FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                TonIA.entries.forEach { ton ->
                    PuceChoix(
                        libellé = ton.libellé,
                        choisi = ton == réglages.ton,
                        onChoisir = { vmIA.définir(réglages.copy(ton = ton)) },
                    )
                }
            }

            // Fournisseur : presets OpenAI-compatible, ou URL libre.
            Text(
                text = "Fournisseur",
                style = MaterialTheme.typography.labelMedium,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 12.dp, bottom = 6.dp),
            )
            androidx.compose.foundation.layout.FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                val presetChoisi = PresetsFournisseurs.firstOrNull { it.base == réglages.base }
                PresetsFournisseurs.forEach { preset ->
                    PuceChoix(
                        libellé = preset.nom,
                        choisi = preset.base == réglages.base,
                        onChoisir = { vmIA.définir(réglages.copy(base = preset.base)) },
                    )
                }
                PuceChoix(
                    libellé = "Autre",
                    choisi = presetChoisi == null,
                    onChoisir = { vmIA.définir(réglages.copy(base = "")) },
                )
            }
            if (PresetsFournisseurs.none { it.base == réglages.base }) {
                ChampRéglage(
                    valeur = réglages.base,
                    surChangement = { vmIA.définir(réglages.copy(base = it)) },
                    indicé = "URL de base (ex. https://…/v1)",
                )
            }

            // Modèle + clé.
            ChampRéglage(
                valeur = réglages.modèle,
                surChangement = { vmIA.définir(réglages.copy(modèle = it)) },
                indicé = "Modèle (ex. gpt-4o-mini, llama-3.1-8b-instant…)",
            )
            ChampRéglage(
                valeur = réglages.clé,
                surChangement = { vmIA.définir(réglages.copy(clé = it)) },
                indicé = "Clé API",
                masqué = true,
            )
        }
    }
}
