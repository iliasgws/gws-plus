package school.greenwood.plus.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import school.greenwood.plus.ui.components.GlassSurface as Surface
import androidx.compose.material3.Text
import school.greenwood.plus.ui.components.GlassTextButton as TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import kotlinx.coroutines.delay
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Briques communes de l'école vivante. Discrètes : le rouge stylo n'apparaît
 * que sur l'action requise, l'accent d'onglet habille ce qui appartient à sa
 * matière, le sage parchemin porte les annotations, les pages portent le contenu.
 */

/**
 * Surface « page » — la carte de contenu standard, rayon 24 dp.
 *
 * [relief] pose une ombre très basse (1 dp suffisent) pour les cartes
 * flottantes de l'accueil ; [bordure] un liseré de 1 dp quand la séparation
 * doit rester explicite. Jamais d'ombre épaisse : le relief reste ambient.
 */
@Composable
fun GwsCard(
    modifier: Modifier = Modifier,
    relief: Dp = 0.dp,
    bordure: BorderStroke? = null,
    content: @Composable () -> Unit,
) {
    Surface(
        modifier = modifier,
        shape = PageShape,
        color = RegistreTheme.colors.page,
        border = bordure,
        shadowElevation = relief,
        content = { content() },
    )
}

/**
 * Puce d'annotation (matière, statut, compteur) — rayon 10 dp, fond sable
 * parchemin. Avec [accent], la puce se met à la couleur de l'onglet.
 */
@Composable
fun Puce(
    label: String,
    modifier: Modifier = Modifier,
    tintRed: Boolean = false,
    accent: GwsAccent? = null,
) {
    val fond = when {
        tintRed -> RegistreTheme.colors.redPen
        accent != null -> accent.conteneur
        else -> RegistreTheme.colors.sage
    }
    val texte = when {
        tintRed -> RegistreTheme.colors.page
        accent != null -> accent.surConteneur
        else -> RegistreTheme.colors.ink
    }
    Box(
        modifier = modifier
            .clip(AnnotationShape)
            .background(fond)
            .padding(horizontal = 8.dp, vertical = 3.dp),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = texte,
        )
    }
}

/** Libellé de section — 13 sp, encre craie, discret ; [pointAccent] ajoute le
 *  point de couleur de l'onglet. */
@Composable
fun SectionLabel(
    text: String,
    modifier: Modifier = Modifier,
    pointAccent: Boolean = false,
) {
    Row(
        modifier = modifier.padding(top = 8.dp, bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (pointAccent) {
            Box(
                modifier = Modifier
                    .size(6.dp)
                    .clip(CircleShape)
                    .background(RegistreTheme.accent.teinte),
            )
        }
        Text(
            text = text,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight(600),
            color = RegistreTheme.colors.chalk,
        )
    }
}

/** État vide : une invitation, pas un manque (docs/product/DESIGN.md §2).
 *  Avec [icone], la marque ludique de l'onglet — un carré d'accent qui sourit. */
@Composable
fun EmptyState(
    titre: String,
    message: String,
    modifier: Modifier = Modifier,
    icone: ImageVector? = null,
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (icone != null) {
            Box(
                modifier = Modifier
                    .size(56.dp)
                    .clip(PageShape)
                    .background(RegistreTheme.accent.conteneur),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = icone,
                    contentDescription = null,
                    tint = RegistreTheme.accent.teinte,
                    modifier = Modifier.size(28.dp),
                )
            }
            Spacer(Modifier.height(4.dp))
        }
        Text(
            text = titre,
            style = MaterialTheme.typography.displaySmall,
            color = RegistreTheme.colors.ink,
        )
        Text(
            text = message,
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
        )
    }
}

/**
 * Entrée en cascade d'une liste : fade + glissée, décalée de [index] × 40 ms
 * (plafonné à 400 ms). La recette du Registre, généralisée aux écrans frères.
 * [déclenché] se pose dans un rememberSaveable de l'écran pour ne rejouer
 * qu'à la première ouverture.
 */
@Composable
fun EntréeCascade(
    déclenché: Boolean,
    index: Int,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    var visible by remember { mutableStateOf(false) }
    LaunchedEffect(déclenché) {
        if (déclenché && !visible) {
            delay((index * 40).coerceAtMost(400).toLong())
            visible = true
        }
    }
    AnimatedVisibility(
        visible = visible,
        modifier = modifier,
        enter = fadeIn(tween(240)) + slideInVertically(tween(280)) { it / 6 },
        exit = fadeOut(tween(140)) + slideOutVertically(tween(200)) { it / 6 },
    ) {
        content()
    }
}

/** Erreur en ligne : pictogramme + texte, teinte stylo rouge, jamais de fond rouge. */
@Composable
fun ErrorInline(
    message: String,
    modifier: Modifier = Modifier,
    icone: ImageVector? = null,
) {
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        if (icone != null) {
            Icon(
                imageVector = icone,
                contentDescription = null,
                tint = RegistreTheme.colors.redPen,
                modifier = Modifier.size(16.dp),
            )
        }
        Text(
            text = message,
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.redPen,
        )
    }
}

/** Bandeau d'erreur non bloquant (issue #21) : quand un contenu connu reste
 *  affiché malgré un échec réseau, l'erreur se pose en bande teintée M3 au-
 *  dessus de lui — le stylo rouge n'écrit que le message, jamais un mur
 *  d'alarme — et un geste « Réessayer » relance le chargement forcé. */
@Composable
fun BandeauErreur(
    message: String,
    réessayer: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
        shape = ControlShape,
        color = MaterialTheme.colorScheme.errorContainer,
    ) {
        Row(
            modifier = Modifier.padding(start = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ErrorInline(
                message = message,
                icone = Icons.Rounded.ErrorOutline,
                modifier = Modifier.weight(1f),
            )
            TextButton(onClick = réessayer, blurRadius = 8.dp) {
                Text(
                    text = "Réessayer",
                    style = MaterialTheme.typography.labelMedium,
                )
            }
        }
    }
}

/** Alerte rouge non permanente (issue #188) : signale une erreur de date sans
 *  masquer le devoir concerné. L'utilisateur la ferme d'un geste. */
@Composable
fun BandeauAlerte(
    message: String,
    fermer: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        modifier = modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
        shape = ControlShape,
        color = MaterialTheme.colorScheme.errorContainer,
    ) {
        Row(
            modifier = Modifier.padding(start = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            ErrorInline(
                message = message,
                icone = Icons.Rounded.ErrorOutline,
                modifier = Modifier.weight(1f),
            )
            TextButton(onClick = fermer, blurRadius = 8.dp) {
                Text(
                    text = "Fermer",
                    style = MaterialTheme.typography.labelMedium,
                )
            }
        }
    }
}

/** Avatar rond de l'élève : image signée si présente, sinon initiales sur sage. */
@Composable
fun GwsAvatar(
    initiales: String,
    imageUrl: String?,
    modifier: Modifier = Modifier,
    size: Int = 36,
) {
    Box(
        modifier = modifier
            .size(size.dp)
            .clip(CircleShape)
            .background(RegistreTheme.colors.sage),
        contentAlignment = Alignment.Center,
    ) {
        // Les initiales restent visibles pendant le chargement et en cas
        // d'échec réseau ; une URL présente ne garantit pas une photo valide.
        Text(
            text = initiales,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight(600),
            color = RegistreTheme.colors.ink,
        )
        if (!imageUrl.isNullOrBlank()) {
            coil3.compose.AsyncImage(
                model = imageUrl,
                contentDescription = null,
                contentScale = ContentScale.Crop,
                modifier = Modifier.matchParentSize(),
            )
        }
    }
}

/*
 * Squelettes (issue #21) : des blocs pulsés à la forme du contenu à venir, pour
 * qu'un premier chargement occupe déjà la page. Pure décoration — aucune
 * sémantique, les lecteurs d'écran ne les voient pas. La géométrie copie les
 * écrans réels (mêmes marges, mêmes écarts) pour que la substitution
 * squelette → contenu ne fasse pas de saut.
 */

/** Bloc pulsé — la brique de base des squelettes : un fond sage qui respire
 *  (alpha 0,35 → 1, aller-retour), découpé à la forme demandée. */
@Composable
fun BlocSquelette(
    modifier: Modifier = Modifier,
    forme: Shape = AnnotationShape,
) {
    val pulsation = rememberInfiniteTransition(label = "squelette")
    val alpha by pulsation.animateFloat(
        initialValue = 0.35f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 700),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulsation",
    )
    Box(
        modifier = modifier
            .clip(forme)
            .background(RegistreTheme.colors.sage.copy(alpha = alpha)),
    )
}

/** Squelette du registre : barre de commandes + date, carte focale « Ce soir »,
 *  dernière actualité, accès rapides puis deux entrées du jour en pages
 *  blanches — la même géométrie que l'écran réel (issue #101). */
@Composable
fun SqueletteRegistre() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(start = 20.dp, end = 20.dp, bottom = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        // Barre de commandes : menu, puis l'élève consulté (issue #104 —
        // plus d'icône d'actualisation, le geste remplace le bouton).
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            BlocSquelette(modifier = Modifier.size(40.dp), forme = CircleShape)
            Spacer(Modifier.weight(1f))
            // La pilule de l'élève sans son nom (issue #105) : avatar + chevron.
            BlocSquelette(
                modifier = Modifier.size(76.dp, 40.dp),
                forme = ControlShape,
            )
        }

        // La date en grosse écriture (souvent deux lignes) et son surligneur.
        BlocSquelette(
            modifier = Modifier
                .width(210.dp)
                .height(34.dp),
            forme = ControlShape,
        )
        BlocSquelette(modifier = Modifier.size(width = 56.dp, height = 5.dp))

        // La carte focale : fond sage, liseré encre discret, comme la vraie « Ce soir ».
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = PageShape,
            color = RegistreTheme.colors.sage,
            border = BorderStroke(1.dp, RegistreTheme.colors.ink.copy(alpha = 0.30f)),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                BlocSquelette(modifier = Modifier.width(90.dp).height(24.dp))
                BlocSquelette(modifier = Modifier.width(170.dp).height(13.dp))
                BlocSquelette(modifier = Modifier.fillMaxWidth().height(16.dp))
                BlocSquelette(modifier = Modifier.fillMaxWidth(0.7f).height(16.dp))
            }
        }

        // Dernière actualité : vignette + deux lignes de texte.
        BlocSquelette(modifier = Modifier.width(140.dp).height(13.dp))
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = PageShape,
            color = RegistreTheme.colors.page,
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                BlocSquelette(modifier = Modifier.size(96.dp, 72.dp), forme = ControlShape)
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    BlocSquelette(modifier = Modifier.fillMaxWidth(0.85f).height(16.dp))
                    BlocSquelette(modifier = Modifier.width(130.dp).height(12.dp))
                    BlocSquelette(modifier = Modifier.fillMaxWidth(0.6f).height(12.dp))
                }
            }
        }

        // Accès rapides : deux cartes flottantes à cercle pastel.
        BlocSquelette(modifier = Modifier.width(110.dp).height(13.dp))
        repeat(2) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    BlocSquelette(modifier = Modifier.size(44.dp), forme = CircleShape)
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.width(120.dp).height(16.dp))
                        BlocSquelette(modifier = Modifier.fillMaxWidth(0.7f).height(12.dp))
                    }
                }
            }
        }

        // Label « Aujourd'hui ».
        BlocSquelette(modifier = Modifier.width(90.dp).height(13.dp))

        // Deux entrées du jour — pages blanches comme les cartes réelles.
        repeat(2) { index ->
            Surface(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(84.dp),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(
                            modifier = Modifier
                                .fillMaxWidth(if (index == 0) 0.85f else 0.7f)
                                .height(16.dp),
                        )
                        BlocSquelette(modifier = Modifier.fillMaxWidth(0.45f).height(12.dp))
                    }
                    if (index == 0) {
                        BlocSquelette(modifier = Modifier.width(44.dp).height(12.dp))
                    } else {
                        BlocSquelette(modifier = Modifier.width(64.dp).height(20.dp), forme = ControlShape)
                    }
                }
            }
        }
    }
}

/** Squelette des devoirs : cartes de devoir sous le sélecteur de jour réel
 *  (toujours affiché au-dessus) — matière, titre, corps déroulé. */
@Composable
fun SqueletteDevoirs(défilable: Boolean = true) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
<<<<<<< HEAD
=======
            .then(if (défilable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
>>>>>>> origin/main
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(2) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        BlocSquelette(modifier = Modifier.width(64.dp).height(20.dp))
                        BlocSquelette(modifier = Modifier.width(48.dp).height(20.dp))
                    }
                    BlocSquelette(
                        modifier = Modifier
                            .fillMaxWidth(if (index == 0) 0.85f else 0.7f)
                            .height(18.dp),
                        forme = ControlShape,
                    )
                    BlocSquelette(modifier = Modifier.fillMaxWidth().height(14.dp))
                    BlocSquelette(modifier = Modifier.fillMaxWidth(0.6f).height(14.dp))
                }
            }
        }
    }
}

/** Squelette des documents : la recherche et les filtres sont rendus en réel
 *  au-dessus ; ici, groupes par matière — monogramme sur annotation puis deux
 *  lignes de texte. */
@Composable
fun SqueletteDocuments(défilable: Boolean = true) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .then(if (défilable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BlocSquelette(modifier = Modifier.width(90.dp).height(13.dp))
        repeat(3) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    // Monogramme du type : annotation 48 dp.
                    BlocSquelette(modifier = Modifier.size(48.dp))
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        BlocSquelette(
                            modifier = Modifier
                                .fillMaxWidth(if (index == 0) 0.8f else 0.65f)
                                .height(15.dp),
                        )
                        BlocSquelette(modifier = Modifier.fillMaxWidth(0.5f).height(12.dp))
                    }
                }
            }
        }
    }
}

/** Squelette des messages : quelques fils — point de direction, sujet,
 *  extrait du dernier message, date. */
@Composable
fun SqueletteMessages() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(4) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(
                            modifier = Modifier.size(6.dp),
                            forme = CircleShape,
                        )
                        BlocSquelette(
                            modifier = Modifier
                                .weight(1f)
                                .height(18.dp),
                            forme = ControlShape,
                        )
                        BlocSquelette(modifier = Modifier.width(24.dp).height(18.dp))
                    }
                    BlocSquelette(
                        modifier = Modifier
                            .fillMaxWidth(if (index % 2 == 0) 0.9f else 0.75f)
                            .height(13.dp),
                    )
                    BlocSquelette(modifier = Modifier.width(120.dp).height(12.dp))
                }
            }
        }
    }
}

/** Squelette des demandes : date de création, titre, puce de statut. */
@Composable
fun SqueletteDemandes() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(3) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    BlocSquelette(modifier = Modifier.width(90.dp).height(12.dp))
                    BlocSquelette(
                        modifier = Modifier
                            .fillMaxWidth(if (index == 0) 0.85f else 0.65f)
                            .height(18.dp),
                        forme = ControlShape,
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.width(70.dp).height(22.dp))
                        BlocSquelette(modifier = Modifier.width(110.dp).height(12.dp))
                    }
                }
            }
        }
    }
}

/** Squelette de la Discipline (issue #195) : badge coloré, titre, description
 *  et puces de score, même géométrie que les cartes réelles. */
@Composable
fun SqueletteDiscipline() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(2) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.size(44.dp), forme = ControlShape)
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            BlocSquelette(
                                modifier = Modifier
                                    .fillMaxWidth(if (index == 0) 0.55f else 0.4f)
                                    .height(16.dp),
                            )
                            BlocSquelette(modifier = Modifier.width(90.dp).height(12.dp))
                        }
                    }
                    BlocSquelette(modifier = Modifier.fillMaxWidth().height(14.dp))
                    BlocSquelette(modifier = Modifier.fillMaxWidth(0.7f).height(14.dp))
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.width(80.dp).height(22.dp))
                        BlocSquelette(modifier = Modifier.width(100.dp).height(22.dp))
                    }
                }
            }
        }
    }
}

/** Squelette de la section communautaire (issue #88) : trois cartes de
 *  suggestion — puce de matière, texte, ligne de votes — même géométrie que
 *  les cartes réelles pour que la substitution ne fasse pas de saut. */
@Composable
fun SqueletteCommunaute() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(3) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.width(80.dp).height(22.dp))
                        BlocSquelette(modifier = Modifier.width(70.dp).height(12.dp))
                    }
                    BlocSquelette(
                        modifier = Modifier
                            .fillMaxWidth(if (index == 0) 0.85f else 0.65f)
                            .height(16.dp),
                        forme = ControlShape,
                    )
                    BlocSquelette(
                        modifier = Modifier
                            .fillMaxWidth(if (index == 1) 0.7f else 0.5f)
                            .height(14.dp),
                        forme = ControlShape,
                    )
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.size(36.dp), forme = ControlShape)
                        BlocSquelette(modifier = Modifier.size(36.dp), forme = ControlShape)
                        BlocSquelette(modifier = Modifier.width(32.dp).height(12.dp))
                    }
                }
            }
        }
    }
}

/** Squelette d'un fil de conversation : séparateur de date, bulles en
 *  alternance — administration à gauche (sage plein), parent à droite (page
 *  bordée sage) — et le composeur posé en bas. */
@Composable
fun SqueletteConversation() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        // Séparateur de date en tête de fil.
        Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
            BlocSquelette(modifier = Modifier.width(120.dp).height(13.dp))
        }
        BulleSquelette(admin = true, largeur = 240.dp, hauteur = 44.dp)
        BulleSquelette(
            admin = false,
            largeur = 180.dp,
            modifier = Modifier.align(Alignment.End),
        )
        BulleSquelette(admin = true, largeur = 200.dp, hauteur = 44.dp)
        BulleSquelette(
            admin = false,
            largeur = 220.dp,
            modifier = Modifier.align(Alignment.End),
        )
        // Le fil respire, le composeur reste collé au bas de l'écran.
        Spacer(Modifier.weight(1f))
        BlocSquelette(
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp),
            forme = ControlShape,
        )
    }
}

/** Une bulle simulée : sage plein pour l'administration, page bordée sage
 *  pour le parent — même vocabulaire que le fil réel. */
@Composable
private fun BulleSquelette(
    admin: Boolean,
    largeur: Dp,
    modifier: Modifier = Modifier,
    hauteur: Dp = 44.dp,
) {
    if (admin) {
        BlocSquelette(
            modifier = modifier
                .width(largeur)
                .height(hauteur),
            forme = ControlShape,
        )
    } else {
        Surface(
            modifier = modifier,
            shape = ControlShape,
            color = RegistreTheme.colors.page,
            border = BorderStroke(1.dp, RegistreTheme.colors.sage),
        ) {
            BlocSquelette(
                modifier = Modifier
                    .padding(horizontal = 12.dp, vertical = 8.dp)
                    .width(largeur)
                    .height(16.dp),
            )
        }
    }
}

/** Squelette du quiz : titre, carte de question, trois réponses bordées. */
@Composable
fun SqueletteQuiz() {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BlocSquelette(
            modifier = Modifier
                .fillMaxWidth(0.7f)
                .height(24.dp),
            forme = ControlShape,
        )
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = PageShape,
            color = RegistreTheme.colors.page,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(20.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                BlocSquelette(modifier = Modifier.fillMaxWidth().height(16.dp))
                BlocSquelette(modifier = Modifier.fillMaxWidth(0.6f).height(16.dp))
            }
        }
        repeat(3) {
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = ControlShape,
                color = RegistreTheme.colors.page,
                border = BorderStroke(1.dp, RegistreTheme.colors.sage),
            ) {
                BlocSquelette(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 14.dp)
                        .height(16.dp),
                )
            }
        }
    }
}

/** Squelette du flux d'actualités : cartes d'actualités avec vignette. */
@Composable
fun SqueletteActualites(défilable: Boolean = true) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .then(if (défilable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        repeat(4) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        BlocSquelette(modifier = Modifier.width(70.dp).height(20.dp))
                        BlocSquelette(
                            modifier = Modifier
                                .fillMaxWidth(if (index % 2 == 0) 0.85f else 0.7f)
                                .height(18.dp),
                            forme = ControlShape,
                        )
                        BlocSquelette(modifier = Modifier.width(120.dp).height(12.dp))
                    }
                    BlocSquelette(
                        modifier = Modifier.size(64.dp),
                        forme = ControlShape,
                    )
                }
            }
        }
    }
}

/**
 * Squelette du détail d'un post. Il vit dans la colonne défilante de
 * [PostDetailScreen] — un défilement imbriqué serait mesuré avec une hauteur
 * infinie et ferait planter l'app au moindre ouvert de post.
 */
@Composable
fun SquelettePostDetail() {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BlocSquelette(
            modifier = Modifier
                .fillMaxWidth()
                .height(200.dp),
            forme = PageShape,
        )
        BlocSquelette(modifier = Modifier.width(80.dp).height(20.dp))
        BlocSquelette(modifier = Modifier.fillMaxWidth(0.9f).height(24.dp), forme = ControlShape)
        BlocSquelette(modifier = Modifier.width(140.dp).height(14.dp))
        Spacer(Modifier.height(8.dp))
        repeat(3) {
            BlocSquelette(modifier = Modifier.fillMaxWidth().height(16.dp))
        }
    }
}

/** Squelette de l'emploi du temps : navigation de semaine, puces de jours, créneaux. */
@Composable
fun SqueletteCours(défilable: Boolean = true) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .then(if (défilable) Modifier.verticalScroll(rememberScrollState()) else Modifier)
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        BlocSquelette(
            modifier = Modifier
                .fillMaxWidth()
                .height(24.dp),
            forme = ControlShape,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            repeat(6) {
                BlocSquelette(
                    modifier = Modifier
                        .width(56.dp)
                        .height(44.dp),
                    forme = ControlShape,
                )
            }
        }
        repeat(4) { index ->
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = PageShape,
                color = RegistreTheme.colors.page,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    BlocSquelette(
                        modifier = Modifier
                            .width(56.dp)
                            .height(36.dp),
                        forme = ControlShape,
                    )
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        BlocSquelette(
                            modifier = Modifier
                                .fillMaxWidth(if (index % 2 == 0) 0.6f else 0.45f)
                                .height(16.dp),
                            forme = ControlShape,
                        )
                        BlocSquelette(modifier = Modifier.width(90.dp).height(12.dp))
                    }
                }
            }
        }
    }
}
