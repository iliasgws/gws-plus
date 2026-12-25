package school.greenwood.plus.ui.screens.registre

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import school.greenwood.plus.AppContainer
import school.greenwood.plus.ui.components.BandeauErreur
import school.greenwood.plus.ui.components.EmptyState
import school.greenwood.plus.ui.components.ErrorInline
import school.greenwood.plus.ui.components.GlassButton as Button
import school.greenwood.plus.ui.components.GlassFloatingScaffold
import school.greenwood.plus.ui.components.GlassIconButton as IconButton
import school.greenwood.plus.ui.components.GwsLoadingIndicator
import school.greenwood.plus.ui.screens.etudiant.contenuNotes
import school.greenwood.plus.ui.screens.etudiant.vmÉtudiant
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Notes de l'enfant en mode parent (accès rapide de l'accueil, issue #179).
 * Même donnée et mêmes cartes que l'onglet élève, mais avec l'en-tête et le
 * bouton Retour des autres sous-écrans parents (issue #251).
 */
@Composable
fun NotesParentScreen(
    container: AppContainer,
    padding: PaddingValues,
    retour: () -> Unit,
) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()

    GlassFloatingScaffold(padding = padding, header = {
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
                text = "Notes",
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
    }) { insets ->
        Box(Modifier.fillMaxSize().background(RegistreTheme.colors.paper)) {
            when {
                (état.chargement || état.rafraichissement) && état.notes.isEmpty() -> Box(
                    Modifier.fillMaxSize().padding(insets),
                    contentAlignment = Alignment.Center,
                ) {
                    GwsLoadingIndicator(color = RegistreTheme.colors.ink)
                }
                état.erreur != null && état.notes.isEmpty() -> Column(
                    Modifier
                        .fillMaxWidth()
                        .padding(insets)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    ErrorInline(message = état.erreur ?: "")
                    Button(
                        onClick = { vm.rafraichir() },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = RegistreTheme.colors.ink,
                            contentColor = RegistreTheme.colors.page,
                        ),
                        shape = ControlShape,
                    ) {
                        Text("Réessayer")
                    }
                }
                état.notes.isEmpty() -> Box(
                    Modifier.fillMaxSize().padding(insets),
                    contentAlignment = Alignment.Center,
                ) {
                    EmptyState(
                        titre = "Aucune note",
                        message = "Les notes publiées par l'école apparaîtront ici.",
                        icone = Icons.Rounded.Grade,
                    )
                }
                else -> LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(
                        start = 16.dp,
                        end = 16.dp,
                        top = insets.calculateTopPadding() + 4.dp,
                        bottom = insets.calculateBottomPadding() + 16.dp,
                    ),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    état.erreur?.let { message ->
                        item(key = "erreur") {
                            BandeauErreur(
                                message = message,
                                réessayer = { vm.rafraichir() },
                            )
                        }
                    }
                    contenuNotes(état)
                }
            }
        }
    }
}
