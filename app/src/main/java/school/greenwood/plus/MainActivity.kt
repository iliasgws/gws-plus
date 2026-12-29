package school.greenwood.plus

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import school.greenwood.plus.ui.AppNav
import school.greenwood.plus.demo.AppÉlèveDémo
import school.greenwood.plus.ui.theme.GwsPlusTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            GwsPlusTheme {
                if (BuildConfig.DEMO_ELEVE) {
                    // Démonstration hors ligne : aucun conteneur, aucun réseau.
                    AppÉlèveDémo()
                } else {
                    val container = (application as GwsApplication).container
                    AppNav(container = container)
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        if (BuildConfig.DEMO_ELEVE) return
        val container = (application as GwsApplication).container
        // Retour au premier plan : la durée d'absence est comparée au réglage
        // (lisible seulement en suspension) — au-delà, les écrans chargés
        // rafraîchissent en silence. Au démarrage à froid, aucun arrêt n'est
        // enregistré : ni coroutine ni lecture des préférences, les init{}
        // chargent déjà. Un cycle arrêt → reprise reste inchangé.
        if (!container.veille.aUnArrêtEnAttente()) return
        lifecycleScope.launch {
            container.veille.enregistrerReprise(container.session.actualisationRetour.first())
        }
    }

    override fun onStop() {
        super.onStop()
        if (BuildConfig.DEMO_ELEVE) return
        (application as GwsApplication).container.veille.enregistrerArrêt()
    }
}
