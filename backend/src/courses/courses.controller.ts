import { Controller, Get, Param } from '@nestjs/common';
import { CoursesService } from './courses.service';

@Controller('api')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Get('catalog')
  getCatalog() {
    return {
      languages: this.courses.getLanguages(),
      courses: this.courses.getCourses(),
    };
  }

  @Get('courses/:courseId')
  getCourse(@Param('courseId') courseId: string) {
    return this.courses.getCourse(courseId);
  }

  @Get('courses/:courseId/lessons/:lessonId')
  getLesson(
    @Param('courseId') courseId: string,
    @Param('lessonId') lessonId: string,
  ) {
    return this.courses.getLesson(courseId, lessonId);
  }
}
