package school.greenwood.plus.data.api

import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.RequestBody
import okhttp3.Response
import okhttp3.ResponseBody
import retrofit2.Retrofit
import retrofit2.converter.scalars.ScalarsConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.QueryMap
import java.io.IOException
import java.util.concurrent.TimeUnit

/*
 * Le serveur Boti expose chaque fonctionnalité sous une route plate : le nom
 * du point d'accès EST la route (pas de /api, pas de .php). Plutôt que cent
 * interfaces miroirs, deux méthodes génériques : un GET à params, un POST
 * multipart. Les dépôts (data/repo) nomment les endpoints et normalisent.
 */

interface BotiApi {
    @GET("{endpoint}")
    suspend fun get(
        @Path("endpoint", encoded = true) endpoint: String,
        @QueryMap params: Map<String, String>,
    ): ResponseBody

    @POST("{endpoint}")
    suspend fun post(
        @Path("endpoint", encoded = true) endpoint: String,
        @Body body: RequestBody,
    ): ResponseBody
}

object BotiHttp {

    /** UA éprouvé par le client de référence ; le serveur grogne sur les inconnues. */
    private const val USER_AGENT =
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 " +
            "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"

    /** Base technique uniquement utilisée par Retrofit pour résoudre les
     *  routes : l'intercepteur réécrit chaque requête vers l'adresse
     *  configurée ([ServeurScolaire.baseActuelle]) avant tout envoi. */
    internal const val BASE_TECHNIQUE = "https://serveur-scolaire.invalid/botiapi/"

    fun client(base: () -> String = { ServeurScolaire.baseActuelle }): OkHttpClient =
        OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(60, TimeUnit.SECONDS)
            .writeTimeout(60, TimeUnit.SECONDS)
            .addInterceptor(RéécrireVersServeur(base))
            .addInterceptor { chain ->
                val req = chain.request().newBuilder()
                    .header("User-Agent", USER_AGENT)
                    .build()
                chain.proceed(req)
            }
            .build()

    fun api(client: OkHttpClient = client()): BotiApi = Retrofit.Builder()
        .baseUrl(BASE_TECHNIQUE)
        .client(client)
        .addConverterFactory(ScalarsConverterFactory.create())
        .build()
        .create(BotiApi::class.java)
}

/**
 * Réécrit la requête Retrofit vers l'adresse du serveur scolaire courante,
 * en conservant la route de point d'accès ([BotiApi] reste une route plate)
 * et la chaîne de requête. Supporte un préfixe de chemin (ex. `/botiapi/` ou
 * `/p/ecole/botiapi/`) et les ports personnalisés.
 */
internal class RéécrireVersServeur(
    private val base: () -> String,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val requête = chain.request()
        val baseUrl = base().toHttpUrlOrNull()
            ?: throw IOException("Adresse du serveur scolaire invalide")
        val basePath = baseUrl.encodedPath.let { if (it.endsWith("/")) it else "$it/" }
        val chemin = requête.url.encodedPath
        val préfixe = PRÉFIXE_TECHNIQUE
        val relatif = if (chemin.startsWith(préfixe)) chemin.removePrefix(préfixe) else chemin.trimStart('/')
        val cible = baseUrl.newBuilder()
            .encodedPath(basePath + relatif)
            .encodedQuery(requête.url.encodedQuery)
            .build()
        val réécrite = requête.newBuilder().url(cible).build()
        return chain.proceed(réécrite)
    }

    private companion object {
        val PRÉFIXE_TECHNIQUE: String =
            BotiHttp.BASE_TECHNIQUE.toHttpUrlOrNull()?.encodedPath ?: "/botiapi/"
    }
}
