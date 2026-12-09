import { Image, type ImageSourcePropType, type ImageStyle, type StyleProp } from 'react-native';
import type { GoodsId } from '../counting/rounds';

const pictures: Record<GoodsId, ImageSourcePropType> = {
  teddy: require('../../assets/goods/teddy.png'),
  car: require('../../assets/goods/car.png'),
  cupcake: require('../../assets/goods/cupcake.png'),
  crayons: require('../../assets/goods/crayons.png'),
  book: require('../../assets/goods/book.png'),
  ball: require('../../assets/goods/ball.png'),
  dinosaur: require('../../assets/goods/dinosaur.png'),
  kite: require('../../assets/goods/kite.png'),
};

export function GoodsPicture({ id, style }: { id: GoodsId; style: StyleProp<ImageStyle> }) {
  return <Image accessible={false} source={pictures[id]} resizeMode="contain" style={style} />;
}
