import 'package:flutter/material.dart';
import '../../../utils/constants/app_colors.dart';

/// The StandUp sun rising over the horizon. It slides up once when it appears.
class SunriseWidget extends StatelessWidget {
  const SunriseWidget({super.key, this.size = 220});

  final double size;

  @override
  Widget build(BuildContext context) {
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0.35, end: 0),
      duration: const Duration(milliseconds: 1100),
      curve: Curves.easeOutCubic,
      builder: (context, offset, child) => ClipRect(
        child: Align(
          alignment: Alignment.topCenter,
          heightFactor: 0.55, // only the top half shows above the horizon
          child: Transform.translate(offset: Offset(0, size * offset), child: child),
        ),
      ),
      child: SizedBox(
        width: size,
        height: size,
        child: Stack(
          alignment: Alignment.center,
          children: [
            _ring(size),
            _ring(size * 0.76),
            Container(
              width: size * 0.5,
              height: size * 0.5,
              decoration: const BoxDecoration(color: AppColors.sunrise, shape: BoxShape.circle),
            ),
          ],
        ),
      ),
    );
  }

  Widget _ring(double d) => Container(
        width: d,
        height: d,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: AppColors.spruceActive),
        ),
      );
}
