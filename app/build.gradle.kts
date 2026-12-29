import java.net.URI

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

val gwsMcpPublicUrl = providers.gradleProperty("gwsMcpPublicUrl").orElse("").get().trimEnd('/')
if (gwsMcpPublicUrl.isNotBlank()) {
    val mcpUri = URI(gwsMcpPublicUrl)
    require(mcpUri.scheme == "https" && mcpUri.host != null && mcpUri.userInfo == null &&
        mcpUri.query == null && mcpUri.fragment == null &&
        (mcpUri.path.isNullOrEmpty() || mcpUri.path == "/")) {
        "gwsMcpPublicUrl must be an HTTPS origin without path, query, or credentials"
    }
}

// Adresse de l'API scolaire (façade /botiapi/ du serveur Boti par défaut, ou
// serveur scolaire auto-hébergé). Le HTTP en clair n'est accepté qu'avec un
// opt-in explicite et un hôte privé/boucle locale (réseau local ou développement).
fun hotePriveOuBoucle(hote: String): Boolean {
    val h = hote.lowercase().trim('[', ']')
    if (h == "localhost" || h.endsWith(".localhost") || h.endsWith(".local") ||
        h.endsWith(".lan") || h.endsWith(".internal") || h.endsWith(".home.arpa")
    ) return true
    val parts = h.split('.')
    if (parts.size == 4) {
        val octets = parts.map { it.toIntOrNull() ?: return false }
        if (octets.any { it !in 0..255 }) return false
        val (a, b) = octets
        return a == 10 || a == 127 || (a == 169 && b == 254) ||
            (a == 172 && b in 16..31) || (a == 192 && b == 168)
    }
    return h == "::1" || h.startsWith("fc") || h.startsWith("fd")
}

val allowInsecureSchoolServer =
    providers.gradleProperty("gwsAllowInsecureSchoolServer").orElse("false").get().trim().lowercase() == "true"
val gwsSchoolServerUrl = providers.gradleProperty("gwsSchoolServerUrl")
    .orElse("https://boti.education/p/greenwood/botiapi/")
    .get()
    .trim()
    .let { if (it.endsWith("/")) it else "$it/" }
val schoolUri = URI(gwsSchoolServerUrl)
require(
    schoolUri.scheme in setOf("https", "http") &&
        schoolUri.host != null && schoolUri.userInfo == null &&
        schoolUri.query == null && schoolUri.fragment == null,
) {
    "gwsSchoolServerUrl must be an HTTP(S) URL without query, fragment, or credentials"
}
require(schoolUri.scheme != "http" || allowInsecureSchoolServer) {
    "gwsSchoolServerUrl must use HTTPS; set gwsAllowInsecureSchoolServer=true only for a private-LAN or development school server"
}
require(schoolUri.scheme != "http" || hotePriveOuBoucle(schoolUri.host)) {
    "gwsSchoolServerUrl HTTP is only allowed for a private-LAN, loopback, or local host"
}

android {
    namespace = "school.greenwood.plus"
    compileSdk = 37

    defaultConfig {
        applicationId = "school.greenwood.plus"
        minSdk = 26
        targetSdk = 36
        versionCode = 145
        versionName = "0.12.0"
        buildConfigField("String", "GWS_MCP_PUBLIC_URL", "\"$gwsMcpPublicUrl\"")
        buildConfigField("String", "GWS_SCHOOL_SERVER_URL", "\"${gwsSchoolServerUrl.replace("\\", "\\\\").replace("\"", "\\\"")}\"")
        buildConfigField("boolean", "GWS_ALLOW_INSECURE_SCHOOL_SERVER", allowInsecureSchoolServer.toString())
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        // L'application réelle est la variante par défaut ; la variante
        // « eleve » (voir buildTypes) est une démonstration hors ligne.
        buildConfigField("boolean", "DEMO_ELEVE", "false")
    }

    signingConfigs {
        getByName("debug") {
            val legacy = file("${System.getProperty("user.home")}/.android/debug.keystore")
            if (legacy.exists()) {
                storeFile = legacy
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }

        /**
         * Démonstration « élève » : une application distincte, installable à
         * côté de la vraie, entièrement hors ligne (aucune permission réseau
         * ni micro, voir app/src/eleve/AndroidManifest.xml). Elle ne sert que
         * des données fictives (demo/DonneesDemo.kt) et ne touche ni au
         * serveur Boti, ni à la communauté, ni aux mises à jour.
         *
         * La variante n'existe qu'en version de test : `assembleRelease` ne
         * la construit pas et le chemin de publication reste inchangé.
         */
        create("eleve") {
            initWith(getByName("debug"))
            applicationIdSuffix = ".eleve"
            versionNameSuffix = "-eleve"
            isDebuggable = true
            signingConfig = signingConfigs.getByName("debug")
            buildConfigField("boolean", "DEMO_ELEVE", "true")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}

/**
 * La démonstration a sa propre version : elle évolue sans jamais changer le
 * versionCode ni le versionName de l'application réelle. La variante n'étant
 * construite qu'en test, cette version n'entre pas dans le chemin de
 * publication.
 */
androidComponents {
    onVariants(selector().withBuildType("eleve")) { variante ->
        variante.outputs.forEach { sortie ->
            sortie.versionCode.set(128)
            sortie.versionName.set("0.14.0-eleve")
        }
    }
}


dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.09.00")
    implementation(composeBom)

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("io.github.kyant0:backdrop:1.0.0")
    implementation("io.github.kyant0:capsule:2.1.1")
    // Expressive loading indicators are not exposed by the stable BOM version.
    implementation("androidx.compose.material3:material3:1.5.0-alpha29")
    // Icônes : ensemble étendu, gelé par AndroidX depuis 1.7.8 — hors BOM.
    implementation("androidx.compose.material:material-icons-extended:1.7.8")
    debugImplementation("androidx.compose.ui:ui-tooling")

    implementation("androidx.core:core-ktx:1.19.0")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.11.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.11.0")
    implementation("androidx.navigation:navigation-compose:2.10.1")
    implementation("androidx.datastore:datastore-preferences:1.2.1")

    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.11.0")
    implementation("com.squareup.retrofit2:retrofit:3.0.0")
    implementation("com.squareup.retrofit2:converter-scalars:3.0.0")
    implementation("com.squareup.okhttp3:okhttp:5.5.0")

    implementation("io.coil-kt.coil3:coil-compose:3.6.3")
    implementation("io.coil-kt.coil3:coil-network-okhttp:3.6.3")

    testImplementation("junit:junit:4.13.2")
    // Serveur HTTP local pour les tests de téléchargement (issues #141).
    testImplementation("com.squareup.okhttp3:mockwebserver:5.5.0")
    // Tests instrumentés : Keystore, DataStore de session (issues #138–#140).
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test:core:1.7.0")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    // Keep the tested app's strict runtime constraints compatible with AndroidX Test 1.7.
    debugImplementation("androidx.concurrent:concurrent-futures:1.2.0")
}
