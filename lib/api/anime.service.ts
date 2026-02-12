import type { Anime, ApiResponse, PaginatedResponse, AnimeFilters } from '@/lib/types/anime'
import { API_CONFIG, getApiUrl } from '@/lib/config/api.config'
//import animesData from '@/app/data/animes.json'

//const mockAnimes: Anime[] = animesData as unknown as Anime[]
const mockAnimes: Anime[] = [];

export async function getAllAnimes(): Promise<ApiResponse<Anime[]>> {
  try {
    // FIXEN A BACKENDET HÍVJUK
    const response = await fetch('http://localhost:3001/api/animes', {
      next: { revalidate: 0 } 
    });
    
    if (!response.ok) throw new Error('Backend hiba');
    
    const result = await response.json();
    // Ha a backend csak listát ad vissza, becsomagoljuk
const finalResult =   Array.isArray(result) ? { success: true, data: result } : result;
console.log("📦 Formázott adat:", finalResult);
  return finalResult;
  } catch (error) {
    console.error('Hiba:', error);
    return { success: false, data: [] };
  }
}


/**
 * Egy konkrét anime lekérése ID alapján
 */
export async function getAnimeById(id: number): Promise<ApiResponse<Anime>> {
  try {
    const url = getApiUrl(API_CONFIG.ENDPOINTS.ANIME_BY_ID, { id });
    
    // Logoljuk ki az URL-t, amit éppen hívunk, hogy ellenőrizhessük a portot/útvonalat
    console.log(`🔍 API hívás indítása (ID: ${id}): ${url}`);

    const response = await fetch(url, {
      cache: 'no-store',
      next: { 
        revalidate: 0, 
        tags: [API_CONFIG.CACHE.TAGS.ANIME, `anime-${id}`] 
      }
    });
    
    if (!response.ok) {
      console.error(`❌ Szerver hiba: ${response.status} ${response.statusText}`);
      throw new Error('Az anime nem található');
    }
    
    const result = await response.json();

    // 1. Logoljuk ki a nyers adatot a backendtől
    console.log(`🚀 Backend nyers válasza (ID: ${id}):`, result);

    // 2. Formátum ellenőrzése és javítása
    const finalResult = (result && result.data) 
      ? result 
      : { success: true, data: result };

    // 3. Logoljuk ki a végeredményt, amit a komponens megkap
    console.log(`📦 Formázott adat a UI-nak (ID: ${id}):`, finalResult);

    return finalResult;

  } catch (error) {
    console.error(`❌ Hiba az anime betöltése közben (ID: ${id}):`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Ismeretlen hiba'
    };
  }
}
/**
 * Animék keresése szűrőkkel
 */
export async function searchAnimes(filters: AnimeFilters): Promise<PaginatedResponse<Anime>> {
  try {
    // Használd ugyanazt az endpointot, amit az összes animénél (pl. /animes)
    const baseUrl = getApiUrl(API_CONFIG.ENDPOINTS.ANIMES); 
    
    const queryParams = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        // Itt figyelj: a backend 'search'-et vagy 'q'-t vagy 'title'-t vár?
        // Ha a Swagger-ben 'q' van, akkor: queryParams.append('q', String(value));
        queryParams.append(key, String(value));
      }
    });

    const url = `${baseUrl}?${queryParams}`;
    console.log("🚀 VALÓDI HÍVÁS INDUL:", url);

    const response = await fetch(url, { cache: 'no-store' });
    
    if (!response.ok) throw new Error('Hiba a szerveroldali keresésnél');

    const result = await response.json();
    console.log("✅ BACKEND VÁLASZA:", result);

    return result;
  } catch (error) {
    console.error("❌ Keresési hiba:", error);
    return { success: false, data: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } };
  }
}
/**
 * Népszerű animék lekérése
 */
export async function getPopularAnimes(limit: number = 6): Promise<ApiResponse<Anime[]>> {
  try {
    const result = await getAllAnimes()
    
    if (!result.success || !result.data) {
      return result
    }
    
    // Rating alapján rendezés és limit
    const popular = [...result.data]
      .sort((a, b) => {
        const ratingB = b.rating || (b.ertekeles ? Number(b.ertekeles) : 0)
        const ratingA = a.rating || (a.ertekeles ? Number(a.ertekeles) : 0)
        return ratingB - ratingA
      })
      .slice(0, limit)
    
    return {
      success: true,
      data: popular
    }
  } catch (error) {
    console.error('Hiba a népszerű animék betöltése közben:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Ismeretlen hiba',
      data: []
    }
  }
}

/**
 * Legújabb animék lekérése
 */
export async function getLatestAnimes(limit: number = 6): Promise<ApiResponse<Anime[]>> {
  try {
    const result = await getAllAnimes()
    
    if (!result.success || !result.data) {
      return result
    }
    
    // Feltöltés dátuma alapján rendezés
    const latest = [...result.data]
      .filter(anime => anime.feltoltesDatuma)
      .sort((a, b) => {
        const dateA = new Date(a.feltoltesDatuma!)
        const dateB = new Date(b.feltoltesDatuma!)
        return dateB.getTime() - dateA.getTime()
      })
      .slice(0, limit)
    
    return {
      success: true,
      data: latest
    }
  } catch (error) {
    console.error('Hiba a legújabb animék betöltése közben:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Ismeretlen hiba',
      data: []
    }
  }
}
console.log("🔥 ANIME SERVICE BETÖLTVE - Most már biztosan látnod kell ezt a terminálban!");