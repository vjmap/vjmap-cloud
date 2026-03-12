import vjmap, { Map, Service } from 'vjmap'
import { ref } from 'vue'
import { flashPos } from '~/utils/map'
interface TextItem {
    value: string
    bounds: string
}
export const useSearchText = (map: Map) => {
    const searchText = ref('')

    const handleSearchText = async (item: any) => {
        let bounds = vjmap.GeoBounds.fromString(item.bounds);
        let center = bounds.center();
        map.flyTo({
            center: map.toLngLat(center),
            zoom: 4
        });
        await flashPos(map, bounds);
    }

    let texts = ref<TextItem[]>([])
    let hasQuery = false;

    const querySearchAsync = async (queryString: string, cb: (arg: any) => void) => {
        
        if (!hasQuery) {
            hasQuery = true;
            let svc = map.getService();
            let param = svc.currentMapParam();
            const key = `${param?.mapid}_${param?.version}_${param?.mapopenway}${svc.getCurWorkspaceName()}`;
            let cacheTexts = localStorage.getItem("search_texts_" + key) ?? '';
            let findFromCache = false;
            try {
                let values = JSON.parse(cacheTexts);
                if (Array.isArray(values)) {
                    texts.value = values;
                    findFromCache = true;
                }
                
            } catch (error) {
                
            }
            if (!findFromCache) {
                let val = await getMapTexts(map);
                texts.value = []
                if (val !== null) {
                    texts.value = val;
                    try {
                        localStorage.setItem("search_texts_" + key, JSON.stringify(texts.value))
                    } catch (error) {
                        
                    }
                }
            }
           
        }
        const results = queryString
          ? texts.value.filter(createFilter(queryString))
          : texts.value
        cb(results)
    }

    const createFilter = (queryString: string) => {
        return (search: TextItem) => {
          return (
            search.value.toLowerCase().indexOf(queryString.toLowerCase()) >= 0
          )
        }
      }
    return {
        searchText,
        handleSearchText,
        querySearchAsync
    }
}


// 在图中查找所有的文本
export const getMapTexts = async (map: Map) => {
    let svc = map.getService();
    // 获取图的所有相关的设备名称
    let res = await svc.openMap({
        mapid: svc.currentMapParam()?.mapid ?? '',
        version: svc.currentMapParam()?.version,
        mapopenway: svc.currentMapParam()?.mapopenway ?? vjmap.MapOpenWay.GeomRender // 以几何数据渲染方式打开
    })
    if (res.error) {
        return null
    }
    let query;
    if (svc.currentMapParam()?.mapopenway == vjmap.MapOpenWay.Memory) {
        // 内存打开方式下，不能查空间数据库，所以只能通过表达式来查询 
        query = await svc.exprQueryFeature({
            expr: `gOutReturn := if((gInFeatureType == 'AcDbText' or  gInFeatureType == 'AcDbMText'  or  gInFeatureType == 'AcDbAttributeDefinition' ), 1, 0);`,
            fields: "text,envelop",
            limit: 100000
        })
    } else {
        // 几何渲染方式下，可能通过空间查询，并且一些块文字或表格文字等，也能查询到，比表达式性能更优
        query = await svc.conditionQueryFeature({
            // 查询所有文字(包括单行文本，多行文本、块注记文字，属性文字) 具体类型数字参考文档"服务端条件查询和表达式查询-支持的cad实体类型"
            condition: `name='12' or name='13' or name='26' or name='27'`,
            fields: "text,envelop",
            limit: 100000
        })
    }
    

    if (!query.result) return [];
    return query.result.map((e: any) => {
        let bounds = map.getEnvelopBounds(e.envelop)
        let item: TextItem  = {
            value: e.text,
            bounds: bounds.toString()
        }
        return item;
    })
}